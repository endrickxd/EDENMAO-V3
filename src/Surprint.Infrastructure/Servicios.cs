using System.Globalization;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;
using Surprint.Application;
using Surprint.Domain;
using Surprint.Domain.Entidades;

namespace Surprint.Infrastructure;

/// <summary>PBKDF2 con sal por usuario, a través del hasher de ASP.NET Core Identity.</summary>
public class HasherDeClaves : IHasherDeClaves
{
    private static readonly PasswordHasher<object> Hasher = new();
    private static readonly object Nadie = new();

    public string Crear(string clave) => Hasher.HashPassword(Nadie, clave);

    public bool Coincide(string hash, string clave) =>
        Hasher.VerifyHashedPassword(Nadie, hash, clave) != PasswordVerificationResult.Failed;
}

public class AlmacenLocal(string carpeta) : IAlmacenDeImagenes
{
    public const int TamanoMaximo = 5 * 1024 * 1024;
    private const string Prefijo = "/uploads/";

    public async Task<string> GuardarAsync(Stream contenido, CancellationToken ct = default)
    {
        using var memoria = new MemoryStream();
        await contenido.CopyToAsync(memoria, ct);
        if (memoria.Length > TamanoMaximo) throw new ReglaDeNegocioException("La imagen supera los 5 MB.");

        // La extensión sale del contenido real, no del nombre que envía el navegador.
        var bytes = memoria.ToArray();
        var extension = Extension(bytes)
            ?? throw new ReglaDeNegocioException("Usa una imagen PNG, JPG o WebP.");
        var nombre = $"{Guid.NewGuid():N}{extension}";
        Directory.CreateDirectory(carpeta);
        await File.WriteAllBytesAsync(Path.Combine(carpeta, nombre), bytes, ct);
        return Prefijo + nombre;
    }

    public bool EsPropia(string url)
    {
        if (!url.StartsWith(Prefijo, StringComparison.Ordinal)) return false;
        var nombre = url[Prefijo.Length..];
        return Guid.TryParseExact(Path.GetFileNameWithoutExtension(nombre), "N", out _)
            && nombre == Path.GetFileName(nombre)
            && File.Exists(Path.Combine(carpeta, nombre));
    }

    private static string? Extension(ReadOnlySpan<byte> b) => b switch
    {
        [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, ..] => ".png",
        [0xFF, 0xD8, 0xFF, ..] => ".jpg",
        [0x52, 0x49, 0x46, 0x46, _, _, _, _, 0x57, 0x45, 0x42, 0x50, ..] => ".webp",
        _ => null
    };
}

public class FacturaPdf(IOptions<OpcionesTienda> opciones) : IGeneradorDeFactura
{
    private const string Azul = "#2323D9";
    private const string Tinta = "#14163D";
    private const string Gris = "#5A5D80";
    private static readonly CultureInfo Cultura = CultureInfo.GetCultureInfo("es-DO");
    private readonly OpcionesTienda _tienda = opciones.Value;

    public byte[] CrearPdf(Pedido pedido) => Document.Create(doc => doc.Page(pagina =>
    {
        pagina.Size(PageSizes.Letter);
        pagina.Margin(48);
        pagina.DefaultTextStyle(t => t.FontSize(10).FontColor(Tinta));

        pagina.Header().Row(fila =>
        {
            fila.RelativeItem().Column(c =>
            {
                c.Item().Text(_tienda.Nombre).FontSize(26).Bold().FontColor(Azul);
                c.Item().Text($"{_tienda.Ciudad}, WhatsApp {_tienda.Whatsapp}").FontColor(Gris);
            });
            fila.ConstantItem(200).AlignRight().Column(c =>
            {
                c.Item().AlignRight().Text($"Factura {pedido.Factura.Numero}").FontSize(14).Bold();
                c.Item().AlignRight().Text($"Pedido {pedido.Codigo}");
                // República Dominicana está en UTC-4 todo el año.
                c.Item().AlignRight().Text(pedido.Factura.FechaEmision.AddHours(-4).ToString("d 'de' MMMM 'de' yyyy", Cultura));
            });
        });

        pagina.Content().PaddingVertical(28).Column(c =>
        {
            c.Spacing(20);
            if (pedido.Estado == EstadoPedido.Cancelado)
                c.Item().Text("Pedido cancelado").FontSize(14).Bold().FontColor("#C4125F");
            c.Item().Column(x =>
            {
                x.Item().Text("Cliente").FontColor(Gris);
                x.Item().Text(pedido.Cliente.NombreCompleto).Bold();
                x.Item().Text(pedido.Direccion);
                x.Item().Text(pedido.Telefono);
            });
            c.Item().Table(t =>
            {
                t.ColumnsDefinition(d => { d.RelativeColumn(5); d.RelativeColumn(); d.RelativeColumn(2); d.RelativeColumn(2); });
                t.Header(h =>
                {
                    h.Cell().Element(Cabecera).Text("Producto");
                    h.Cell().Element(Cabecera).AlignRight().Text("Cant.");
                    h.Cell().Element(Cabecera).AlignRight().Text("Precio");
                    h.Cell().Element(Cabecera).AlignRight().Text("Importe");
                });
                foreach (var l in pedido.Lineas)
                {
                    t.Cell().Element(Celda).Column(x =>
                    {
                        x.Item().Text(l.NombreProducto).Bold();
                        var detalle = string.Join(", ", new[] { l.NombreTecnica, l.Medida, l.Texto is null ? null : $"texto: {l.Texto}" }.Where(s => s is not null));
                        if (detalle != "") x.Item().Text(detalle).FontColor(Gris);
                    });
                    t.Cell().Element(Celda).AlignRight().Text(l.Cantidad.ToString());
                    t.Cell().Element(Celda).AlignRight().Text(Dinero(l.PrecioUnitario));
                    t.Cell().Element(Celda).AlignRight().Text(Dinero(l.Importe));
                }
            });
            c.Item().AlignRight().Width(220).Column(x =>
            {
                x.Spacing(4);
                Total(x, "Subtotal", pedido.Subtotal);
                Total(x, $"ITBIS ({pedido.PorcentajeItbis:0.##} %)", pedido.Itbis);
                x.Item().PaddingTop(6).BorderTop(1.5f).BorderColor(Azul).PaddingTop(6).Row(r =>
                {
                    r.RelativeItem().Text("Total").FontSize(13).Bold();
                    r.AutoItem().Text(Dinero(pedido.Total)).FontSize(13).Bold();
                });
            });
        });

        pagina.Footer().Text("Comprobante interno sin valor fiscal.").FontSize(9).FontColor(Gris);
    })).GeneratePdf();

    private static void Total(ColumnDescriptor c, string nombre, decimal valor) => c.Item().Row(r =>
    {
        r.RelativeItem().Text(nombre).FontColor(Gris);
        r.AutoItem().Text(Dinero(valor));
    });

    private static IContainer Cabecera(IContainer c) =>
        c.BorderBottom(1.5f).BorderColor(Azul).PaddingBottom(6).DefaultTextStyle(t => t.Bold());

    private static IContainer Celda(IContainer c) => c.BorderBottom(0.5f).BorderColor("#D5D7EA").PaddingVertical(8);

    private static string Dinero(decimal v) => "RD$ " + v.ToString("N2", CultureInfo.InvariantCulture);
}
