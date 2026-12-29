namespace Surprint.Domain.Entidades;

/// <summary>Silueta que la web dibuja para previsualizar el producto.</summary>
public enum Silueta { Camiseta, Polo, Taza, TazaAlta, Gorra, Bolso, Afiche, Banner, Sticker, Tarjeta }

public class Categoria : Entidad
{
    public required string Nombre { get; set; }
    public required string Descripcion { get; set; }
    public List<Producto> Productos { get; set; } = [];
}

/// <summary>Método de impresión (serigrafía, bordado...). Su precio se suma a cada unidad.</summary>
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

    /// <summary>Colores disponibles en formato #RRGGBB.</summary>
    public List<string> Colores { get; set; } = [];

    /// <summary>Tallas o medidas. Vacío si el producto es de medida única.</summary>
    public List<string> Medidas { get; set; } = [];

    public int CategoriaId { get; set; }
    public Categoria Categoria { get; set; } = null!;
    public List<Tecnica> Tecnicas { get; set; } = [];

    public void RetirarStock(int cantidad)
    {
        if (cantidad > Stock)
            throw new ReglaDeNegocioException(Stock == 0
                ? $"{Nombre} está agotado."
                : $"Solo quedan {Stock} unidades de {Nombre}.");
        Stock -= cantidad;
    }
}
