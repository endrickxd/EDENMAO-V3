using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Surprint.Domain.Entidades;

namespace Surprint.Application;

public record GuardarResenaDto(int Estrellas, string Comentario);
public record ResenaDto(int Id, int UsuarioId, string Nombre, string? FotoUrl, int Estrellas, string Comentario,
    DateTime Fecha, bool CompraVerificada, int ProductoId, string Producto);

public class ResenaValidator : AbstractValidator<GuardarResenaDto>
{
    public ResenaValidator()
    {
        RuleFor(x => x.Estrellas).InclusiveBetween(1, 5).WithMessage("Elige de 1 a 5 estrellas.");
        RuleFor(x => x.Comentario).Texto("tu opinión", 500);
        RuleFor(x => x.Comentario).Must(c => c.Trim().Length >= 10).When(x => !string.IsNullOrWhiteSpace(x.Comentario))
            .WithMessage("Cuéntanos un poco más, al menos 10 caracteres.");
    }
}

public class ResenasServicio(IContexto db)
{
    public Task<List<ResenaDto>> DelProductoAsync(int productoId, CancellationToken ct) =>
        ConsultarAsync(db.Resenas.Where(r => r.ProductoId == productoId), 100, ct);

    public Task<List<ResenaDto>> RecientesAsync(CancellationToken ct) =>
        ConsultarAsync(db.Resenas.Where(r => r.Estrellas >= 4), 6, ct);

    public async Task GuardarAsync(int productoId, int usuarioId, GuardarResenaDto datos, CancellationToken ct)
    {
        if (!await db.Productos.AnyAsync(p => p.Id == productoId, ct))
            throw new NoEncontradoException("Ese producto ya no está en el catálogo.");
        var resena = await db.Resenas.FirstOrDefaultAsync(r => r.ProductoId == productoId && r.UsuarioId == usuarioId, ct);
        if (resena is null)
        {
            resena = new Resena { ProductoId = productoId, UsuarioId = usuarioId, Comentario = "" };
            db.Resenas.Add(resena);
        }
        resena.Estrellas = datos.Estrellas;
        resena.Comentario = datos.Comentario.Trim();
        resena.Fecha = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
    }

    public async Task EliminarAsync(int id, int? usuarioId, CancellationToken ct)
    {
        var resena = await db.Resenas.FirstOrDefaultAsync(r => r.Id == id && (usuarioId == null || r.UsuarioId == usuarioId), ct)
            ?? throw new NoEncontradoException("La reseña no existe.");
        db.Resenas.Remove(resena);
        await db.SaveChangesAsync(ct);
    }

    private Task<List<ResenaDto>> ConsultarAsync(IQueryable<Resena> consulta, int limite, CancellationToken ct) =>
        (from r in consulta
         join u in db.Usuarios on r.UsuarioId equals u.Id
         join p in db.Productos on r.ProductoId equals p.Id
         orderby r.Fecha descending
         select new ResenaDto(r.Id, u.Id, u.Nombre, u.FotoUrl, r.Estrellas, r.Comentario, r.Fecha,
             db.Pedidos.Any(o => o.ClienteId == u.Id && o.Estado == EstadoPedido.Entregado && o.Lineas.Any(l => l.ProductoId == p.Id)),
             p.Id, p.Nombre))
        .Take(limite).ToListAsync(ct);
}
