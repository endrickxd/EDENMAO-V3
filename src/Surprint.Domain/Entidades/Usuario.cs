namespace Surprint.Domain.Entidades;

public enum Rol { Cliente, Administrador }

public enum Genero { Femenino, Masculino, Otro, PrefieroNoDecir }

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

    public Guid SelloSeguridad { get; set; } = Guid.NewGuid();

    public int IntentosFallidos { get; private set; }
    public DateTime? BloqueadoHasta { get; private set; }

    public const int MaximoDeIntentos = 5;
    public static readonly TimeSpan DuracionDelBloqueo = TimeSpan.FromMinutes(15);

    public bool EstaBloqueado(DateTime ahora) => BloqueadoHasta > ahora;

    public void RegistrarFallo(DateTime ahora)
    {
        IntentosFallidos++;
        if (IntentosFallidos < MaximoDeIntentos) return;
        IntentosFallidos = 0;
        BloqueadoHasta = ahora + DuracionDelBloqueo;
    }

    public void RegistrarAcceso()
    {
        IntentosFallidos = 0;
        BloqueadoHasta = null;
    }

    public string? RecuperacionHash { get; private set; }
    public DateTime? RecuperacionPedida { get; private set; }

    public static readonly TimeSpan VigenciaDeRecuperacion = TimeSpan.FromMinutes(30);
    public static readonly TimeSpan EsperaEntreCorreos = TimeSpan.FromMinutes(1);

    public bool PuedePedirRecuperacion(DateTime ahora) =>
        Activo && (RecuperacionPedida is null || ahora - RecuperacionPedida >= EsperaEntreCorreos);

    public bool RecuperacionVigente(DateTime ahora) =>
        Activo && RecuperacionHash is not null && ahora - RecuperacionPedida < VigenciaDeRecuperacion;

    public void PedirRecuperacion(string hash, DateTime ahora)
    {
        RecuperacionHash = hash;
        RecuperacionPedida = ahora;
    }

    public void CambiarClave(string passwordHash)
    {
        PasswordHash = passwordHash;
        SelloSeguridad = Guid.NewGuid();
        RecuperacionHash = null;
        RecuperacionPedida = null;
        RegistrarAcceso();
    }

    public string NombreCompleto => $"{Nombre} {Apellido}";
}
