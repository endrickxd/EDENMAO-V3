namespace Surprint.Domain.Entidades;

public class Resena
{
    public int Id { get; set; }
    public int ProductoId { get; set; }
    public int UsuarioId { get; set; }
    public Usuario Usuario { get; set; } = null!;
    public int Estrellas { get; set; }
    public required string Comentario { get; set; }
    public DateTime Fecha { get; set; } = DateTime.UtcNow;
}
