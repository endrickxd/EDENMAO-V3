using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Surprint.Domain.Entidades;

namespace Surprint.Application;

/// <summary>Acceso a datos que necesitan los casos de uso. Lo implementa Infrastructure.</summary>
public interface IContexto
{
    DbSet<Usuario> Usuarios { get; }
    DbSet<Categoria> Categorias { get; }
    DbSet<Tecnica> Tecnicas { get; }
    DbSet<Producto> Productos { get; }
    DbSet<Pedido> Pedidos { get; }
    Task<int> SaveChangesAsync(CancellationToken ct = default);
}

public interface IHasherDeClaves
{
    string Crear(string clave);
    bool Coincide(string hash, string clave);
}

public interface IAlmacenDeImagenes
{
    /// <summary>Valida que el contenido sea PNG, JPG o WebP y devuelve la URL pública.</summary>
    Task<string> GuardarAsync(Stream contenido, CancellationToken ct = default);

    /// <summary>Indica si la URL corresponde a un archivo guardado por este almacén.</summary>
    bool EsPropia(string url);
}

public interface IGeneradorDeFactura
{
    byte[] CrearPdf(Pedido pedido);
}

public class OpcionesTienda
{
    public string Nombre { get; set; } = "SurPrint";
    public string Ciudad { get; set; } = "";
    public string Whatsapp { get; set; } = "";
    public decimal PorcentajeItbis { get; set; } = 18;

    /// <summary>Dirección pública del sitio, usada en los enlaces que salen por WhatsApp.</summary>
    public string UrlPublica { get; set; } = "";
}

public class NoEncontradoException(string mensaje) : Exception(mensaje);

public class CredencialesException(string mensaje) : Exception(mensaje);

public static class Reglas
{
    public const string PatronTelefono = @"^\+?[0-9][0-9\s\-()]{8,18}$";

    public static IRuleBuilderOptions<T, string?> Telefono<T>(this IRuleBuilder<T, string?> regla) => regla
        .Matches(PatronTelefono).WithMessage("Escribe un teléfono válido, por ejemplo 809-555-0101.")
        .Must(t => t is null || t.Count(char.IsDigit) is >= 10 and <= 15)
        .WithMessage("El teléfono debe tener al menos 10 dígitos.");

    public static IRuleBuilderOptions<T, string> Clave<T>(this IRuleBuilder<T, string> regla) => regla
        .NotEmpty().WithMessage("Escribe una contraseña.")
        .MinimumLength(8).WithMessage("Usa al menos 8 caracteres.")
        .MaximumLength(100).WithMessage("Usa 100 caracteres como máximo.")
        .Matches("[A-Za-zÁ-ú]").WithMessage("Incluye al menos una letra.")
        .Matches("[0-9]").WithMessage("Incluye al menos un número.");

    public static IRuleBuilderOptions<T, string> Texto<T>(this IRuleBuilder<T, string> regla, string campo, int maximo) => regla
        .NotEmpty().WithMessage($"Escribe {campo}.")
        .MaximumLength(maximo).WithMessage($"Usa {maximo} caracteres como máximo.");
}
