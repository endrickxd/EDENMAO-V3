using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Surprint.Domain.Entidades;

namespace Surprint.Application;

public interface IContexto
{
    DbSet<Usuario> Usuarios { get; }
    DbSet<Categoria> Categorias { get; }
    DbSet<Tecnica> Tecnicas { get; }
    DbSet<Producto> Productos { get; }
    DbSet<Pedido> Pedidos { get; }
    DbSet<Resena> Resenas { get; }
    void Descartar();
    Task<int> SaveChangesAsync(CancellationToken ct = default);
}

public interface IHasherDeClaves
{
    string Crear(string clave);
    bool Coincide(string hash, string clave);
}

public interface IAlmacenDeImagenes
{
    Task<string> GuardarAsync(Stream contenido, CancellationToken ct = default);

    bool EsPropia(string url);
}

public record Correo(string Para, string Nombre, string Asunto, string Texto, string Html);

public interface ICorreos
{
    bool Disponible { get; }
    void Encolar(Correo correo);
}

public interface IGeneradorDeFactura
{
    byte[] CrearPdf(Pedido pedido);
}

public class OpcionesTienda
{
    public string Nombre { get; set; } = "SurPrint";
    public string Ciudad { get; set; } = "";
    public string Direccion { get; set; } = "";
    public string Horario { get; set; } = "";
    public string Coordenadas { get; set; } = "";
    public string Instagram { get; set; } = "";
    public string MapaUrl { get; set; } = "";
    public string Whatsapp { get; set; } = "";
    public decimal PorcentajeItbis { get; set; } = 18;

    public string UrlPublica { get; set; } = "";
}

public class NoEncontradoException(string mensaje) : Exception(mensaje);

public class CredencialesException(string mensaje) : Exception(mensaje);

public class BloqueoException(string mensaje) : Exception(mensaje);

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

    public static IRuleBuilderOptions<T, string> Correo<T>(this IRuleBuilder<T, string> regla) => regla
        .Texto("tu correo", 150)
        .Matches(@"^\s*[^@\s]+@[^@\s]+\.[^@\s]{2,}\s*$").WithMessage("Escribe un correo válido, por ejemplo nombre@correo.com.");

    public static IRuleBuilderOptions<T, string> NombrePropio<T>(this IRuleBuilder<T, string> regla, string campo) => regla
        .Texto(campo, 50)
        .Must(t => string.IsNullOrWhiteSpace(t) || t.Trim().All(c => char.IsLetter(c) || c is ' ' or '.' or '-' or '\''))
        .WithMessage("Usa solo letras.")
        .Must(t => string.IsNullOrWhiteSpace(t) || t.Any(char.IsLetter)).WithMessage("Usa solo letras.");

    public static IRuleBuilderOptions<T, string> Texto<T>(this IRuleBuilder<T, string> regla, string campo, int maximo) => regla
        .NotEmpty().WithMessage($"Escribe {campo}.")
        .MaximumLength(maximo).WithMessage($"Usa {maximo} caracteres como máximo.");
}
