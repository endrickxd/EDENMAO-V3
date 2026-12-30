using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Surprint.Domain;
using Surprint.Domain.Entidades;

namespace Surprint.Application;

public record LineaNuevaDto(int ProductoId, int? TecnicaId, int Cantidad, string? Color, string? Medida,
    string? Texto, string? DisenoUrl);
public record PedidoNuevoDto(string Telefono, string Direccion, string? Notas, List<LineaNuevaDto> Lineas,
    Guid ClaveSolicitud);
public record AvanceDto(string? Nota, string? PruebaUrl);
public record ComentarioDto(string Comentario);
public record MotivoDto(string? Motivo);

public record LineaDto(int ProductoId, string Producto, Silueta Silueta, string? Tecnica, decimal PrecioUnitario, int Cantidad,
    decimal Importe, string? Color, string? Medida, string? Texto, string? DisenoUrl);
public record CambioDto(EstadoPedido Estado, string? Nota, DateTime Fecha);
public record PedidoResumenDto(string Codigo, EstadoPedido Estado, DateTime Fecha, decimal Total, int Unidades,
    string Cliente, string? ClienteFoto, EstadoPedido? SiguientePaso);
public record PedidoDto(string Codigo, EstadoPedido Estado, DateTime Fecha, string Cliente, string Telefono,
    string Direccion, string? Notas, string? PruebaUrl, decimal Subtotal, decimal PorcentajeItbis, decimal Itbis,
    decimal Total, bool SePuedeCancelar, EstadoPedido? SiguientePaso, List<LineaDto> Lineas,
    List<CambioDto> Historial, string FacturaNumero, string FacturaUrl, string WhatsappCliente, string WhatsappTienda);

public record ClienteDto(int Id, string Nombre, string Email, string? Telefono, string? FotoUrl, bool Activo,
    DateTime FechaRegistro, int Pedidos);
public record EstadoConteoDto(EstadoPedido Estado, int Cantidad);
public record StockBajoDto(int Id, string Nombre, int Stock);
public record ResumenDto(decimal VentasDelMes, int PedidosDelMes, int Clientes, List<EstadoConteoDto> PorEstado,
    List<StockBajoDto> StockBajo);

public class PedidoNuevoValidator : AbstractValidator<PedidoNuevoDto>
{
    public PedidoNuevoValidator(IAlmacenDeImagenes imagenes)
    {
        RuleFor(x => x.Telefono).NotEmpty().WithMessage("Escribe un teléfono para avisarte.");
        RuleFor(x => x.Telefono).Telefono().When(x => !string.IsNullOrEmpty(x.Telefono));
        RuleFor(x => x.ClaveSolicitud).NotEmpty().WithMessage("Recarga la página e inténtalo de nuevo.");
        RuleFor(x => x.Direccion).Texto("la dirección de entrega", 200);
        RuleFor(x => x.Notas).MaximumLength(500).WithMessage("Usa 500 caracteres como máximo.");
        RuleFor(x => x.Lineas).NotEmpty().WithMessage("Añade al menos un producto.")
            .Must(l => l is null || l.Count <= 50).WithMessage("Un pedido admite 50 productos distintos como máximo.");
        RuleForEach(x => x.Lineas).ChildRules(l =>
        {
            l.RuleFor(x => x.Cantidad).InclusiveBetween(1, 1000).WithMessage("La cantidad debe estar entre 1 y 1000.");
            l.RuleFor(x => x.Texto).MaximumLength(60).WithMessage("Usa 60 caracteres como máximo en el texto.");
            l.RuleFor(x => x.DisenoUrl).Must(u => imagenes.EsPropia(u!)).When(x => !string.IsNullOrEmpty(x.DisenoUrl))
                .WithMessage("Sube el diseño desde el personalizador.");
        });
    }
}

public class AvanceValidator : AbstractValidator<AvanceDto>
{
    public AvanceValidator(IAlmacenDeImagenes imagenes)
    {
        RuleFor(x => x.Nota).MaximumLength(300).WithMessage("Usa 300 caracteres como máximo.");
        RuleFor(x => x.PruebaUrl).Must(u => imagenes.EsPropia(u!)).When(x => !string.IsNullOrEmpty(x.PruebaUrl))
            .WithMessage("Sube el boceto desde el formulario.");
    }
}

public class ComentarioValidator : AbstractValidator<ComentarioDto>
{
    public ComentarioValidator() => RuleFor(x => x.Comentario).Texto("qué quieres cambiar", 280);
}

public class MotivoValidator : AbstractValidator<MotivoDto>
{
    public MotivoValidator() =>
        RuleFor(x => x.Motivo).MaximumLength(300).WithMessage("Usa 300 caracteres como máximo.");
}

public class PedidosServicio(IContexto db, IGeneradorDeFactura facturas, IOptions<OpcionesTienda> opciones)
{
    private readonly OpcionesTienda _tienda = opciones.Value;

    public async Task<PedidoDto> CrearAsync(int clienteId, PedidoNuevoDto datos, CancellationToken ct)
    {
        for (var intento = 1; ; intento++)
        {
            var existente = await Completos().FirstOrDefaultAsync(
                p => p.ClienteId == clienteId && p.ClaveSolicitud == datos.ClaveSolicitud, ct);
            if (existente is not null) return ADto(existente);

            try
            {
                return await IntentarCrearAsync(clienteId, datos, ct);
            }
            catch (DbUpdateException) when (intento < 4)
            {
                db.Descartar();
            }
        }
    }

    private async Task<PedidoDto> IntentarCrearAsync(int clienteId, PedidoNuevoDto datos, CancellationToken ct)
    {
        var cliente = await db.Usuarios.FirstAsync(u => u.Id == clienteId, ct);
        var ids = datos.Lineas.Select(l => l.ProductoId).Distinct().ToList();
        var productos = await db.Productos.Include(p => p.Tecnicas)
            .Where(p => ids.Contains(p.Id)).ToDictionaryAsync(p => p.Id, ct);
        var lineas = datos.Lineas.Select(l => CrearLinea(l, productos)).ToList();

        var ultimo = await db.Pedidos.IgnoreQueryFilters().MaxAsync(p => (string?)p.Codigo, ct);
        var correlativo = ultimo is null ? 1 : int.Parse(ultimo[3..]) + 1;
        var pedido = new Pedido($"SP-{correlativo:D6}", cliente, datos.Telefono.Trim(), datos.Direccion.Trim(),
            string.IsNullOrWhiteSpace(datos.Notas) ? null : datos.Notas.Trim(), lineas, _tienda.PorcentajeItbis,
            datos.ClaveSolicitud);
        db.Pedidos.Add(pedido);
        await db.SaveChangesAsync(ct);
        return ADto(pedido);
    }

    private static LineaPedido CrearLinea(LineaNuevaDto l, Dictionary<int, Producto> productos)
    {
        if (!productos.TryGetValue(l.ProductoId, out var producto))
            throw new ReglaDeNegocioException("Uno de los productos ya no está disponible. Quítalo del carrito.");
        var tecnica = l.TecnicaId is null ? null : producto.Tecnicas.FirstOrDefault(t => t.Id == l.TecnicaId)
            ?? throw new ReglaDeNegocioException($"{producto.Nombre} no admite esa técnica.");
        if (producto.Tecnicas.Count > 0 && tecnica is null)
            throw new ReglaDeNegocioException($"Elige una técnica para {producto.Nombre}.");
        if (l.Color is not null && !producto.Colores.Contains(l.Color))
            throw new ReglaDeNegocioException($"{producto.Nombre} no está disponible en ese color.");
        if (producto.Medidas.Count > 0 && (l.Medida is null || !producto.Medidas.Contains(l.Medida)))
            throw new ReglaDeNegocioException($"Elige una medida para {producto.Nombre}.");

        producto.RetirarStock(l.Cantidad);
        return new LineaPedido
        {
            Producto = producto,
            NombreProducto = producto.Nombre,
            NombreTecnica = tecnica?.Nombre,
            PrecioUnitario = producto.Precio + (tecnica?.Precio ?? 0),
            Cantidad = l.Cantidad,
            Color = l.Color,
            Medida = producto.Medidas.Count > 0 ? l.Medida : null,
            Texto = string.IsNullOrWhiteSpace(l.Texto) ? null : l.Texto.Trim(),
            DisenoUrl = string.IsNullOrEmpty(l.DisenoUrl) ? null : l.DisenoUrl
        };
    }

    public Task<List<PedidoResumenDto>> DelClienteAsync(int clienteId, CancellationToken ct) =>
        ResumirAsync(db.Pedidos.Where(p => p.ClienteId == clienteId), ct);

    public Task<List<PedidoResumenDto>> TodosAsync(CancellationToken ct) => ResumirAsync(db.Pedidos, ct);

    private static async Task<List<PedidoResumenDto>> ResumirAsync(IQueryable<Pedido> consulta, CancellationToken ct)
    {
        var pedidos = await consulta.AsNoTracking().Include(p => p.Cliente).Include(p => p.Lineas)
            .OrderByDescending(p => p.Id).Take(200).ToListAsync(ct);
        return [.. pedidos.Select(p => new PedidoResumenDto(p.Codigo, p.Estado, p.FechaRegistro, p.Total,
            p.Lineas.Sum(l => l.Cantidad), p.Cliente.NombreCompleto, p.Cliente.FotoUrl, p.SiguientePasoDelTaller))];
    }

    public async Task<PedidoDto> ObtenerAsync(string codigo, int? clienteId, CancellationToken ct) =>
        ADto(await BuscarAsync(codigo, clienteId, ct));

    public Task<PedidoDto> AprobarAsync(string codigo, int clienteId, CancellationToken ct) =>
        CambiarAsync(codigo, clienteId, p => p.Aprobar(), ct);

    public Task<PedidoDto> PedirCambiosAsync(string codigo, int clienteId, string comentario, CancellationToken ct) =>
        CambiarAsync(codigo, clienteId, p => p.PedirCambios(comentario.Trim()), ct);

    public Task<PedidoDto> CancelarAsync(string codigo, int? clienteId, string? motivo, CancellationToken ct) =>
        CambiarAsync(codigo, clienteId, p => p.Cancelar(motivo), ct);

    public Task<PedidoDto> AvanzarAsync(string codigo, AvanceDto datos, CancellationToken ct) =>
        CambiarAsync(codigo, null, p => p.Avanzar(
            string.IsNullOrWhiteSpace(datos.Nota) ? null : datos.Nota.Trim(),
            string.IsNullOrEmpty(datos.PruebaUrl) ? null : datos.PruebaUrl), ct);

    public async Task<(string Nombre, byte[] Pdf)> FacturaAsync(Guid token, CancellationToken ct)
    {
        var pedido = await Completos().FirstOrDefaultAsync(p => p.Factura.Token == token, ct)
            ?? throw new NoEncontradoException("La factura no existe.");
        return ($"{pedido.Factura.Numero}.pdf", facturas.CrearPdf(pedido));
    }

    public async Task<ResumenDto> ResumenAsync(CancellationToken ct)
    {
        var hoy = DateTime.UtcNow;
        var inicio = new DateTime(hoy.Year, hoy.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        var totales = await db.Pedidos
            .Where(p => p.FechaRegistro >= inicio && p.Estado != EstadoPedido.Cancelado)
            .Select(p => p.Total).ToListAsync(ct);
        var estados = await db.Pedidos.GroupBy(p => p.Estado)
            .Select(g => new EstadoConteoDto(g.Key, g.Count())).ToListAsync(ct);
        var bajos = await db.Productos.Where(p => p.Stock <= 10).OrderBy(p => p.Stock).Take(8)
            .Select(p => new StockBajoDto(p.Id, p.Nombre, p.Stock)).ToListAsync(ct);
        var clientes = await db.Usuarios.CountAsync(u => u.Rol == Rol.Cliente, ct);
        return new ResumenDto(totales.Sum(), totales.Count, clientes, estados, bajos);
    }

    public Task<List<ClienteDto>> ClientesAsync(CancellationToken ct) => db.Usuarios
        .Where(u => u.Rol == Rol.Cliente).OrderByDescending(u => u.Id)
        .Select(u => new ClienteDto(u.Id, u.Nombre + " " + u.Apellido, u.Email, u.Telefono, u.FotoUrl, u.Activo,
            u.FechaRegistro, db.Pedidos.Count(p => p.ClienteId == u.Id)))
        .ToListAsync(ct);

    public async Task CambiarActivoAsync(int clienteId, bool activo, CancellationToken ct)
    {
        var cliente = await db.Usuarios.FirstOrDefaultAsync(u => u.Id == clienteId && u.Rol == Rol.Cliente, ct)
            ?? throw new NoEncontradoException("El cliente no existe.");
        cliente.Activo = activo;
        await db.SaveChangesAsync(ct);
    }

    private async Task<PedidoDto> CambiarAsync(string codigo, int? clienteId, Action<Pedido> accion, CancellationToken ct)
    {
        var pedido = await BuscarAsync(codigo, clienteId, ct);
        accion(pedido);
        await db.SaveChangesAsync(ct);
        return ADto(pedido);
    }

    private async Task<Pedido> BuscarAsync(string codigo, int? clienteId, CancellationToken ct) =>
        await Completos().FirstOrDefaultAsync(p => p.Codigo == codigo && (clienteId == null || p.ClienteId == clienteId), ct)
        ?? throw new NoEncontradoException("No encontramos ese pedido.");

    private IQueryable<Pedido> Completos() => db.Pedidos.IgnoreQueryFilters().Where(p => !p.Eliminado)
        .Include(p => p.Cliente).Include(p => p.Factura).Include(p => p.Historial)
        .Include(p => p.Lineas).ThenInclude(l => l.Producto);

    private PedidoDto ADto(Pedido p)
    {
        var facturaUrl = $"/api/facturas/{p.Factura.Token}";
        var enlace = _tienda.UrlPublica.TrimEnd('/') + facturaUrl;
        return new PedidoDto(p.Codigo, p.Estado, p.FechaRegistro, p.Cliente.NombreCompleto, p.Telefono, p.Direccion,
            p.Notas, p.PruebaUrl, p.Subtotal, p.PorcentajeItbis, p.Itbis, p.Total, p.SePuedeCancelar,
            p.SiguientePasoDelTaller,
            [.. p.Lineas.Select(l => new LineaDto(l.ProductoId, l.NombreProducto, l.Producto.Silueta, l.NombreTecnica,
                l.PrecioUnitario, l.Cantidad, l.Importe, l.Color, l.Medida, l.Texto, l.DisenoUrl))],
            [.. p.Historial.OrderBy(h => h.Id).Select(h => new CambioDto(h.Estado, h.Nota, h.Fecha))],
            p.Factura.Numero, facturaUrl,
            EnlaceWhatsapp.Crear(p.Telefono, $"Hola {p.Cliente.Nombre}, aquí tienes la factura {p.Factura.Numero} de tu pedido {p.Codigo} en {_tienda.Nombre} por RD$ {p.Total:N2}: {enlace}"),
            EnlaceWhatsapp.Crear(_tienda.Whatsapp, $"Hola {_tienda.Nombre}, escribo por mi pedido {p.Codigo}. Esta es la factura: {enlace}"));
    }
}

public static class EnlaceWhatsapp
{
    public static string Crear(string telefono, string mensaje)
    {
        var digitos = new string([.. telefono.Where(char.IsDigit)]);
        if (digitos.Length == 10) digitos = "1" + digitos;
        return $"https://wa.me/{digitos}?text={Uri.EscapeDataString(mensaje)}";
    }
}
