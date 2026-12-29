namespace Surprint.Domain.Entidades;

public abstract class Entidad
{
    public int Id { get; set; }
    public DateTime FechaRegistro { get; set; } = DateTime.UtcNow;

    /// <summary>Borrado lógico: el contexto oculta estas filas en todas las consultas.</summary>
    public bool Eliminado { get; set; }
}
