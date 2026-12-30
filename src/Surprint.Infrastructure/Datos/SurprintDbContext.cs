using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using Surprint.Application;
using Surprint.Domain.Entidades;

namespace Surprint.Infrastructure.Datos;

public class SurprintDbContext(DbContextOptions<SurprintDbContext> opciones) : DbContext(opciones), IContexto
{
    public DbSet<Usuario> Usuarios => Set<Usuario>();
    public DbSet<Categoria> Categorias => Set<Categoria>();
    public DbSet<Tecnica> Tecnicas => Set<Tecnica>();
    public DbSet<Producto> Productos => Set<Producto>();
    public DbSet<Pedido> Pedidos => Set<Pedido>();
    public DbSet<Resena> Resenas => Set<Resena>();

    public void Descartar() => ChangeTracker.Clear();

    protected override void ConfigureConventions(ModelConfigurationBuilder c)
    {
        c.Properties<decimal>().HavePrecision(18, 2);
        c.Properties<DateTime>().HaveConversion<FechaUtc>();
        c.Properties<Rol>().HaveConversion<string>().HaveMaxLength(20);
        c.Properties<Genero>().HaveConversion<string>().HaveMaxLength(20);
        c.Properties<Silueta>().HaveConversion<string>().HaveMaxLength(20);
        c.Properties<EstadoPedido>().HaveConversion<string>().HaveMaxLength(30);
    }

    protected override void OnModelCreating(ModelBuilder m)
    {
        m.Entity<Usuario>(e =>
        {
            e.HasQueryFilter(u => !u.Eliminado);
            e.HasIndex(u => u.Email).IsUnique();
            e.Property(u => u.Email).HasMaxLength(150);
            e.Property(u => u.PasswordHash).HasMaxLength(255);
            e.Property(u => u.Nombre).HasMaxLength(50);
            e.Property(u => u.Apellido).HasMaxLength(50);
            e.Property(u => u.Telefono).HasMaxLength(30);
            e.Property(u => u.Direccion).HasMaxLength(200);
            e.Property(u => u.FotoUrl).HasMaxLength(100);
            e.Property(u => u.RecuperacionHash).HasMaxLength(64);
            e.HasIndex(u => u.RecuperacionHash);
        });
        m.Entity<Categoria>(e =>
        {
            e.HasQueryFilter(c => !c.Eliminado);
            e.Property(c => c.Nombre).HasMaxLength(50);
            e.Property(c => c.Descripcion).HasMaxLength(200);
        });
        m.Entity<Tecnica>(e =>
        {
            e.HasQueryFilter(t => !t.Eliminado);
            e.Property(t => t.Nombre).HasMaxLength(50);
            e.Property(t => t.Descripcion).HasMaxLength(200);
        });
        m.Entity<Producto>(e =>
        {
            e.HasQueryFilter(p => !p.Eliminado);
            e.Property(p => p.Nombre).HasMaxLength(80);
            e.Property(p => p.Descripcion).HasMaxLength(300);
            e.Property(p => p.ImagenUrl).HasMaxLength(100);
            e.Property(p => p.Stock).IsConcurrencyToken();
            e.HasOne(p => p.Categoria).WithMany(c => c.Productos).OnDelete(DeleteBehavior.Restrict);
        });
        m.Entity<Pedido>(e =>
        {
            e.HasQueryFilter(p => !p.Eliminado);
            e.HasIndex(p => p.Codigo).IsUnique();
            e.HasIndex(p => new { p.ClienteId, p.ClaveSolicitud }).IsUnique();
            e.Property(p => p.Codigo).HasMaxLength(20);
            e.Property(p => p.Estado).IsConcurrencyToken();
            e.Property(p => p.Telefono).HasMaxLength(30);
            e.Property(p => p.Direccion).HasMaxLength(200);
            e.Property(p => p.Notas).HasMaxLength(500);
            e.Property(p => p.PruebaUrl).HasMaxLength(100);
            e.HasOne(p => p.Cliente).WithMany().HasForeignKey(p => p.ClienteId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(p => p.Factura).WithOne().HasForeignKey<Factura>(f => f.PedidoId);
            e.HasMany(p => p.Historial).WithOne().HasForeignKey(h => h.PedidoId);
            e.HasMany(p => p.Lineas).WithOne().HasForeignKey(l => l.PedidoId);
        });
        m.Entity<LineaPedido>(e =>
        {
            e.ToTable("LineasPedido");
            e.Property(l => l.NombreProducto).HasMaxLength(80);
            e.Property(l => l.NombreTecnica).HasMaxLength(50);
            e.Property(l => l.Color).HasMaxLength(7);
            e.Property(l => l.Medida).HasMaxLength(30);
            e.Property(l => l.Texto).HasMaxLength(60);
            e.Property(l => l.DisenoUrl).HasMaxLength(100);
            e.HasOne(l => l.Producto).WithMany().OnDelete(DeleteBehavior.Restrict);
        });
        m.Entity<Resena>(e =>
        {
            e.HasIndex(r => new { r.ProductoId, r.UsuarioId }).IsUnique();
            e.Property(r => r.Comentario).HasMaxLength(500);
            e.HasOne<Producto>().WithMany(p => p.Resenas).HasForeignKey(r => r.ProductoId);
            e.HasOne(r => r.Usuario).WithMany().OnDelete(DeleteBehavior.Restrict);
        });
        m.Entity<CambioEstado>(e =>
        {
            e.ToTable("CambiosEstado");
            e.Property(h => h.Nota).HasMaxLength(320);
        });
        m.Entity<Factura>(e =>
        {
            e.ToTable("Facturas");
            e.HasIndex(f => f.Numero).IsUnique();
            e.HasIndex(f => f.Token).IsUnique();
            e.Property(f => f.Numero).HasMaxLength(20);
        });
    }

    private class FechaUtc() : ValueConverter<DateTime, DateTime>(
        f => f, f => DateTime.SpecifyKind(f, DateTimeKind.Utc));
}
