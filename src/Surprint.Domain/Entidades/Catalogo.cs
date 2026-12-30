namespace Surprint.Domain.Entidades;

public enum Silueta { Camiseta, Polo, Taza, TazaAlta, Gorra, Bolso, Afiche, Banner, Sticker, Tarjeta }

public class Categoria : Entidad
{
    public required string Nombre { get; set; }
    public required string Descripcion { get; set; }
    public List<Producto> Productos { get; set; } = [];
}

public class Tecnica : Entidad
{
    public required string Nombre { get; set; }
    public required string Descripcion { get; set; }
    public decimal Precio { get; set; }
    public List<Producto> Productos { get; set; } = [];
}

public class Producto : Entidad
{
    public required string Nombre { get; set; }
    public required string Descripcion { get; set; }
    public decimal Precio { get; set; }
    public int Stock { get; set; }
    public Silueta Silueta { get; set; }
    public string? ImagenUrl { get; set; }

    public List<string> Colores { get; set; } = [];

    public List<string> Medidas { get; set; } = [];

    public int CategoriaId { get; set; }
    public Categoria Categoria { get; set; } = null!;
    public List<Tecnica> Tecnicas { get; set; } = [];
    public List<Resena> Resenas { get; set; } = [];

    public void RetirarStock(int cantidad)
    {
        if (cantidad > Stock)
            throw new ReglaDeNegocioException(Stock == 0
                ? $"{Nombre} está agotado."
                : $"Solo quedan {Stock} unidades de {Nombre}.");
        Stock -= cantidad;
    }
}
