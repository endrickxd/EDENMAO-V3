namespace Surprint.Domain.Entidades;

public enum Rol { Cliente, Administrador }

public enum Genero { Femenino, Masculino, Otro, PrefieroNoDecir }

/// <summary>Toda persona con cuenta. Cliente y administrador comparten perfil; los distingue el rol.</summary>
public class Usuario : Entidad
{
    public required string Email { get; set; }
    public string PasswordHash { get; set; } = "";
    public required string Nombre { get; set; }
    public required string Apellido { get; set; }
    public string? Telefono { get; set; }
    public string? Direccion { get; set; }
    public Genero? Genero { get; set; }
    public string? FotoUrl { get; set; }
    public Rol Rol { get; set; } = Rol.Cliente;
    public bool Activo { get; set; } = true;

    /// <summary>Cambia con la contraseña para invalidar las sesiones abiertas en otros equipos.</summary>
    public Guid SelloSeguridad { get; set; } = Guid.NewGuid();

    public string NombreCompleto => $"{Nombre} {Apellido}";
}
