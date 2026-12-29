using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Surprint.Domain;
using Surprint.Domain.Entidades;

namespace Surprint.Application;

public record RegistroDto(string Nombre, string Apellido, string Email, string Clave);
public record LoginDto(string Email, string Clave);
public record PerfilDto(string Nombre, string Apellido, string? Telefono, string? Direccion, Genero? Genero);
public record CambioClaveDto(string ClaveActual, string ClaveNueva);

public record UsuarioDto(int Id, string Email, string Nombre, string Apellido, string? Telefono, string? Direccion,
    Genero? Genero, string? FotoUrl, Rol Rol)
{
    public static UsuarioDto De(Usuario u) =>
        new(u.Id, u.Email, u.Nombre, u.Apellido, u.Telefono, u.Direccion, u.Genero, u.FotoUrl, u.Rol);
}

public class RegistroValidator : AbstractValidator<RegistroDto>
{
    public RegistroValidator()
    {
        RuleFor(x => x.Nombre).Texto("tu nombre", 50);
        RuleFor(x => x.Apellido).Texto("tu apellido", 50);
        RuleFor(x => x.Email).Texto("tu correo", 150)
            .EmailAddress().WithMessage("Escribe un correo válido, por ejemplo nombre@correo.com.");
        RuleFor(x => x.Clave).Clave();
    }
}

public class LoginValidator : AbstractValidator<LoginDto>
{
    public LoginValidator()
    {
        RuleFor(x => x.Email).NotEmpty().WithMessage("Escribe tu correo.");
        RuleFor(x => x.Clave).NotEmpty().WithMessage("Escribe tu contraseña.");
    }
}

public class PerfilValidator : AbstractValidator<PerfilDto>
{
    public PerfilValidator()
    {
        RuleFor(x => x.Nombre).Texto("tu nombre", 50);
        RuleFor(x => x.Apellido).Texto("tu apellido", 50);
        RuleFor(x => x.Telefono).Telefono().When(x => !string.IsNullOrWhiteSpace(x.Telefono));
        RuleFor(x => x.Direccion).MaximumLength(200).WithMessage("Usa 200 caracteres como máximo.");
        RuleFor(x => x.Genero).IsInEnum().WithMessage("Elige una opción de la lista.");
    }
}

public class CambioClaveValidator : AbstractValidator<CambioClaveDto>
{
    public CambioClaveValidator()
    {
        RuleFor(x => x.ClaveActual).NotEmpty().WithMessage("Escribe tu contraseña actual.");
        RuleFor(x => x.ClaveNueva).Clave();
    }
}

public class CuentasServicio(IContexto db, IHasherDeClaves hasher, IAlmacenDeImagenes imagenes)
{
    // Se compara también cuando el correo no existe, para que el tiempo de respuesta no lo delate.
    private static string? _hashFicticio;

    public async Task<Usuario> RegistrarAsync(RegistroDto datos, CancellationToken ct)
    {
        var email = Normalizar(datos.Email);
        if (await db.Usuarios.IgnoreQueryFilters().AnyAsync(u => u.Email == email, ct))
            throw new ReglaDeNegocioException("Ya existe una cuenta con ese correo.");

        var usuario = new Usuario
        {
            Email = email,
            Nombre = datos.Nombre.Trim(),
            Apellido = datos.Apellido.Trim(),
            PasswordHash = hasher.Crear(datos.Clave)
        };
        db.Usuarios.Add(usuario);
        await db.SaveChangesAsync(ct);
        return usuario;
    }

    public async Task<Usuario> EntrarAsync(LoginDto datos, CancellationToken ct)
    {
        var email = Normalizar(datos.Email);
        var usuario = await db.Usuarios.FirstOrDefaultAsync(u => u.Email == email, ct);
        _hashFicticio ??= hasher.Crear(Guid.NewGuid().ToString());
        var coincide = hasher.Coincide(usuario?.PasswordHash ?? _hashFicticio, datos.Clave);

        if (usuario is null || !coincide)
            throw new CredencialesException("El correo o la contraseña no coinciden.");
        if (!usuario.Activo)
            throw new CredencialesException("Esta cuenta está desactivada. Escríbenos por WhatsApp para reactivarla.");
        return usuario;
    }

    public async Task<Usuario> ObtenerAsync(int id, CancellationToken ct) =>
        await db.Usuarios.FirstOrDefaultAsync(u => u.Id == id, ct)
        ?? throw new NoEncontradoException("La cuenta no existe.");

    public async Task<UsuarioDto> ActualizarPerfilAsync(int id, PerfilDto datos, CancellationToken ct)
    {
        var usuario = await ObtenerAsync(id, ct);
        usuario.Nombre = datos.Nombre.Trim();
        usuario.Apellido = datos.Apellido.Trim();
        usuario.Telefono = VacioANulo(datos.Telefono);
        usuario.Direccion = VacioANulo(datos.Direccion);
        usuario.Genero = datos.Genero;
        await db.SaveChangesAsync(ct);
        return UsuarioDto.De(usuario);
    }

    public async Task<UsuarioDto> CambiarFotoAsync(int id, Stream? foto, CancellationToken ct)
    {
        var usuario = await ObtenerAsync(id, ct);
        usuario.FotoUrl = foto is null ? null : await imagenes.GuardarAsync(foto, ct);
        await db.SaveChangesAsync(ct);
        return UsuarioDto.De(usuario);
    }

    public async Task<Usuario> CambiarClaveAsync(int id, CambioClaveDto datos, CancellationToken ct)
    {
        var usuario = await ObtenerAsync(id, ct);
        if (!hasher.Coincide(usuario.PasswordHash, datos.ClaveActual))
            throw new ReglaDeNegocioException("La contraseña actual no es correcta.");
        usuario.PasswordHash = hasher.Crear(datos.ClaveNueva);
        usuario.SelloSeguridad = Guid.NewGuid();
        await db.SaveChangesAsync(ct);
        return usuario;
    }

    private static string Normalizar(string email) => email.Trim().ToLowerInvariant();
    private static string? VacioANulo(string? texto) => string.IsNullOrWhiteSpace(texto) ? null : texto.Trim();
}
