using System.Linq.Expressions;
using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Surprint.Domain;
using Surprint.Domain.Entidades;

namespace Surprint.Application;

public record CategoriaDto(int Id, string Nombre, string Descripcion, int CantidadProductos);
public record TecnicaDto(int Id, string Nombre, string Descripcion, decimal Precio);
public record ProductoDto(int Id, string Nombre, string Descripcion, decimal Precio, int Stock, Silueta Silueta,
    string? ImagenUrl, List<string> Colores, List<string> Medidas, int CategoriaId, string Categoria,
    List<TecnicaDto> Tecnicas, double? Calificacion, int CantidadResenas);

public record GuardarCategoriaDto(string Nombre, string Descripcion);
public record GuardarProductoDto(string Nombre, string Descripcion, decimal Precio, int Stock, Silueta Silueta,
    string? ImagenUrl, List<string> Colores, List<string> Medidas, int CategoriaId, List<int> TecnicaIds);

public class CategoriaValidator : AbstractValidator<GuardarCategoriaDto>
{
    public CategoriaValidator()
    {
        RuleFor(x => x.Nombre).Texto("el nombre", 50);
        RuleFor(x => x.Descripcion).Texto("la descripción", 200);
    }
}

public class ProductoValidator : AbstractValidator<GuardarProductoDto>
{
    public ProductoValidator(IAlmacenDeImagenes imagenes)
    {
        RuleFor(x => x.Nombre).Texto("el nombre", 80);
        RuleFor(x => x.Descripcion).Texto("la descripción", 300);
        RuleFor(x => x.Precio).InclusiveBetween(1, 1_000_000).WithMessage("El precio debe estar entre 1 y 1,000,000.")
            .PrecisionScale(18, 2, true).WithMessage("Usa dos decimales como máximo.");
        RuleFor(x => x.Stock).InclusiveBetween(0, 100_000).WithMessage("El stock debe estar entre 0 y 100,000.");
        RuleFor(x => x.Silueta).IsInEnum().WithMessage("Elige una silueta de la lista.");
        RuleFor(x => x.ImagenUrl).Must(u => imagenes.EsPropia(u!)).When(x => !string.IsNullOrEmpty(x.ImagenUrl))
            .WithMessage("Sube la imagen desde el formulario.");
        RuleFor(x => x.Colores).NotEmpty().WithMessage("Añade al menos un color.")
            .Must(c => c.Count <= 12).WithMessage("Usa 12 colores como máximo.");
        RuleForEach(x => x.Colores).Matches("^#[0-9A-Fa-f]{6}$").WithMessage("Usa colores con formato #RRGGBB.");
        RuleFor(x => x.Medidas).Must(m => m.Count <= 12).WithMessage("Usa 12 medidas como máximo.");
        RuleForEach(x => x.Medidas).Texto("la medida", 30);
    }
}

public class CatalogoServicio(IContexto db)
{
    private static readonly Expression<Func<Producto, ProductoDto>> ADto = p => new ProductoDto(
        p.Id, p.Nombre, p.Descripcion, p.Precio, p.Stock, p.Silueta, p.ImagenUrl, p.Colores, p.Medidas,
        p.CategoriaId, p.Categoria.Nombre,
        p.Tecnicas.OrderBy(t => t.Precio).Select(t => new TecnicaDto(t.Id, t.Nombre, t.Descripcion, t.Precio)).ToList(),
        p.Resenas.Average(r => (double?)r.Estrellas), p.Resenas.Count);

    public Task<List<CategoriaDto>> CategoriasAsync(CancellationToken ct) => db.Categorias
        .OrderBy(c => c.Id)
        .Select(c => new CategoriaDto(c.Id, c.Nombre, c.Descripcion, c.Productos.Count))
        .ToListAsync(ct);

    public Task<List<TecnicaDto>> TecnicasAsync(CancellationToken ct) => db.Tecnicas
        .OrderBy(t => t.Nombre)
        .Select(t => new TecnicaDto(t.Id, t.Nombre, t.Descripcion, t.Precio))
        .ToListAsync(ct);

    public Task<List<ProductoDto>> ProductosAsync(CancellationToken ct) => db.Productos
        .OrderBy(p => p.CategoriaId).ThenBy(p => p.Id)
        .Select(ADto).ToListAsync(ct);

    public async Task<ProductoDto> ProductoAsync(int id, CancellationToken ct) =>
        await db.Productos.Where(p => p.Id == id).Select(ADto).FirstOrDefaultAsync(ct)
        ?? throw new NoEncontradoException("Ese producto ya no está en el catálogo.");

    public async Task<ProductoDto> GuardarProductoAsync(int? id, GuardarProductoDto datos, CancellationToken ct)
    {
        if (!await db.Categorias.AnyAsync(c => c.Id == datos.CategoriaId, ct))
            throw new ReglaDeNegocioException("Elige una categoría.");
        var nombre = datos.Nombre.Trim();
        if (await db.Productos.AnyAsync(p => p.Nombre == nombre && p.Id != id, ct))
            throw new ReglaDeNegocioException("Ya existe un producto con ese nombre.");
        var tecnicas = await db.Tecnicas.Where(t => datos.TecnicaIds.Contains(t.Id)).ToListAsync(ct);

        Producto producto;
        if (id is null)
        {
            producto = new Producto { Nombre = datos.Nombre, Descripcion = datos.Descripcion };
            db.Productos.Add(producto);
        }
        else
        {
            producto = await db.Productos.Include(p => p.Tecnicas).FirstOrDefaultAsync(p => p.Id == id, ct)
                ?? throw new NoEncontradoException("El producto no existe.");
        }

        producto.Nombre = nombre;
        producto.Descripcion = datos.Descripcion.Trim();
        producto.Precio = datos.Precio;
        producto.Stock = datos.Stock;
        producto.Silueta = datos.Silueta;
        producto.ImagenUrl = string.IsNullOrEmpty(datos.ImagenUrl) ? null : datos.ImagenUrl;
        producto.Colores = datos.Colores;
        producto.Medidas = datos.Medidas;
        producto.CategoriaId = datos.CategoriaId;
        producto.Tecnicas = tecnicas;
        await db.SaveChangesAsync(ct);
        return await ProductoAsync(producto.Id, ct);
    }

    public async Task EliminarProductoAsync(int id, CancellationToken ct)
    {
        var producto = await db.Productos.FirstOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new NoEncontradoException("El producto no existe.");
        producto.Eliminado = true;
        await db.SaveChangesAsync(ct);
    }

    public async Task GuardarCategoriaAsync(int? id, GuardarCategoriaDto datos, CancellationToken ct)
    {
        var nombre = datos.Nombre.Trim();
        if (await db.Categorias.AnyAsync(c => c.Nombre == nombre && c.Id != id, ct))
            throw new ReglaDeNegocioException("Ya existe una categoría con ese nombre.");

        if (id is null)
        {
            db.Categorias.Add(new Categoria { Nombre = nombre, Descripcion = datos.Descripcion.Trim() });
        }
        else
        {
            var categoria = await CategoriaAsync(id.Value, ct);
            categoria.Nombre = nombre;
            categoria.Descripcion = datos.Descripcion.Trim();
        }
        await db.SaveChangesAsync(ct);
    }

    public async Task EliminarCategoriaAsync(int id, CancellationToken ct)
    {
        var categoria = await CategoriaAsync(id, ct);
        if (await db.Productos.AnyAsync(p => p.CategoriaId == id, ct))
            throw new ReglaDeNegocioException("Mueve o elimina primero los productos de esta categoría.");
        categoria.Eliminado = true;
        await db.SaveChangesAsync(ct);
    }

    private async Task<Categoria> CategoriaAsync(int id, CancellationToken ct) =>
        await db.Categorias.FirstOrDefaultAsync(c => c.Id == id, ct)
        ?? throw new NoEncontradoException("La categoría no existe.");
}
