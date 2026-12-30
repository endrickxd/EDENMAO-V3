using System.Net;
using System.Security.Cryptography;
using System.Text;
using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Surprint.Domain;
using Surprint.Domain.Entidades;

namespace Surprint.Application;

public record RegistroDto(string Nombre, string Apellido, string Email, string Clave);
public record LoginDto(string Email, string Clave);
public record PerfilDto(string Nombre, string Apellido, string? Telefono, string? Direccion, Genero? Genero);
public record CambioClaveDto(string ClaveActual, string ClaveNueva);
public record RecuperarDto(string Email);
public record RestablecerDto(string Token, string ClaveNueva);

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
        RuleFor(x => x.Nombre).NombrePropio("tu nombre");
        RuleFor(x => x.Apellido).NombrePropio("tu apellido");
        RuleFor(x => x.Email).Correo();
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
        RuleFor(x => x.Nombre).NombrePropio("tu nombre");
        RuleFor(x => x.Apellido).NombrePropio("tu apellido");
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

public class RecuperarValidator : AbstractValidator<RecuperarDto>
{
    public RecuperarValidator() => RuleFor(x => x.Email).Correo();
}

public class RestablecerValidator : AbstractValidator<RestablecerDto>
{
    public RestablecerValidator()
    {
        RuleFor(x => x.Token).NotEmpty().MaximumLength(100).WithMessage("El enlace no es válido.");
        RuleFor(x => x.ClaveNueva).Clave();
    }
}

public class CuentasServicio(IContexto db, IHasherDeClaves hasher, IAlmacenDeImagenes imagenes, ICorreos correos, IOptions<OpcionesTienda> tienda)
{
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

        var ahora = DateTime.UtcNow;
        if (usuario?.EstaBloqueado(ahora) == true) throw Bloqueo(usuario, ahora);
        if (usuario is null || !coincide)
        {
            if (usuario is not null)
            {
                usuario.RegistrarFallo(ahora);
                await db.SaveChangesAsync(ct);
                if (usuario.EstaBloqueado(ahora)) throw Bloqueo(usuario, ahora);
            }
            throw new CredencialesException("El correo o la contraseña no coinciden.");
        }
        if (!usuario.Activo)
            throw new CredencialesException("Esta cuenta está desactivada. Escríbenos por WhatsApp para reactivarla.");
        usuario.RegistrarAcceso();
        await db.SaveChangesAsync(ct);
        return usuario;
    }

    private static BloqueoException Bloqueo(Usuario usuario, DateTime ahora)
    {
        var minutos = (int)Math.Ceiling((usuario.BloqueadoHasta!.Value - ahora).TotalMinutes);
        return new BloqueoException($"Demasiados intentos. Vuelve a probar en {minutos} {(minutos == 1 ? "minuto" : "minutos")}.");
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
        usuario.CambiarClave(hasher.Crear(datos.ClaveNueva));
        await db.SaveChangesAsync(ct);
        return usuario;
    }

    public async Task PedirRecuperacionAsync(RecuperarDto datos, CancellationToken ct)
    {
        if (!correos.Disponible)
            throw new ReglaDeNegocioException("La recuperación por correo no está disponible ahora. Escríbenos por WhatsApp.");

        var email = Normalizar(datos.Email);
        var ahora = DateTime.UtcNow;
        var usuario = await db.Usuarios.FirstOrDefaultAsync(u => u.Email == email, ct);
        if (usuario?.PuedePedirRecuperacion(ahora) != true) return;

        var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        usuario.PedirRecuperacion(Huella(token), ahora);
        await db.SaveChangesAsync(ct);
        correos.Encolar(CorreoDeRecuperacion(usuario, token));
    }

    public async Task RestablecerClaveAsync(RestablecerDto datos, CancellationToken ct)
    {
        var huella = Huella(datos.Token);
        var usuario = await db.Usuarios.FirstOrDefaultAsync(u => u.RecuperacionHash == huella, ct);
        if (usuario?.RecuperacionVigente(DateTime.UtcNow) != true)
            throw new ReglaDeNegocioException("Este enlace ya se usó o venció. Pide uno nuevo.");
        usuario.CambiarClave(hasher.Crear(datos.ClaveNueva));
        await db.SaveChangesAsync(ct);
    }

    private Correo CorreoDeRecuperacion(Usuario usuario, string token)
    {
        var enlace = $"{tienda.Value.UrlPublica.TrimEnd('/')}/restablecer#{token}";
        var minutos = (int)Usuario.VigenciaDeRecuperacion.TotalMinutes;
        var aviso = $"El enlace vence en {minutos} minutos y solo sirve una vez. Si no lo pediste, ignora este correo: tu contraseña sigue igual.";
        return new Correo(usuario.Email, usuario.NombreCompleto, $"Cambia tu contraseña de {tienda.Value.Nombre}",
            $"Hola, {usuario.Nombre}.\n\nAbre este enlace para elegir una contraseña nueva:\n{enlace}\n\n{aviso}\n\n{tienda.Value.Nombre}\n{tienda.Value.Direccion}",
            $"""
            <div style="max-width:480px;margin:0 auto;padding:32px 24px;font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#15181f">
              <p style="margin:0 0 24px;font-size:24px;font-weight:bold;color:#1f4fff">{WebUtility.HtmlEncode(tienda.Value.Nombre)}</p>
              <p>Hola, {WebUtility.HtmlEncode(usuario.Nombre)}.</p>
              <p>Recibimos una solicitud para cambiar tu contraseña.</p>
              <p style="margin:28px 0"><a href="{WebUtility.HtmlEncode(enlace)}" style="display:inline-block;padding:14px 24px;border-radius:12px;background:#1f4fff;color:#ffffff;font-weight:bold;text-decoration:none">Elegir una contraseña nueva</a></p>
              <p style="color:#4a5160">{aviso}</p>
              <p style="margin-top:32px;font-size:14px;color:#4a5160">{WebUtility.HtmlEncode(tienda.Value.Direccion)}</p>
            </div>
            """);
    }

    private static string Huella(string token) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

    private static string Normalizar(string email) => email.Trim().ToLowerInvariant();
    private static string? VacioANulo(string? texto) => string.IsNullOrWhiteSpace(texto) ? null : texto.Trim();
}
