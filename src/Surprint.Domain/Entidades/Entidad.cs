namespace Surprint.Domain.Entidades;

public abstract class Entidad
{
    public int Id { get; set; }
    public DateTime FechaRegistro { get; set; } = DateTime.UtcNow;

    public bool Eliminado { get; set; }
}
