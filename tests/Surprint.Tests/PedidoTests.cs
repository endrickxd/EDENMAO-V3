using Surprint.Application;
using Surprint.Domain;
using Surprint.Domain.Entidades;

namespace Surprint.Tests;

public class PedidoTests
{
    private static readonly Usuario Cliente = new() { Id = 1, Email = "a@b.c", Nombre = "Ana", Apellido = "Paz" };

    private static Pedido Crear(int cantidad = 3, decimal precio = 333.33m, Producto? producto = null) =>
        new("SP-000001", Cliente, "809-555-0101", "Barahona", null,
            [new LineaPedido { Producto = producto ?? new Producto { Nombre = "Taza", Descripcion = "x" }, NombreProducto = "Taza", PrecioUnitario = precio, Cantidad = cantidad }], 18);

    [Fact]
    public void Calcula_subtotal_itbis_y_total()
    {
        var pedido = Crear();
        Assert.Equal(999.99m, pedido.Subtotal);
        Assert.Equal(180.00m, pedido.Itbis);
        Assert.Equal(1179.99m, pedido.Total);
        Assert.Equal("F-000001", pedido.Factura.Numero);
    }

    [Fact]
    public void Recorre_todos_los_estados_en_orden()
    {
        var pedido = Crear();
        pedido.Avanzar(null, null);
        pedido.Avanzar(null, "/uploads/x.png");
        pedido.PedirCambios("Más grande");
        pedido.Avanzar(null, "/uploads/y.png");
        pedido.Aprobar();
        pedido.Avanzar(null, null);
        pedido.Avanzar(null, null);

        Assert.Equal(
            [EstadoPedido.Recibido, EstadoPedido.EnDiseno, EstadoPedido.EsperandoAprobacion, EstadoPedido.EnDiseno,
             EstadoPedido.EsperandoAprobacion, EstadoPedido.EnProduccion, EstadoPedido.Listo, EstadoPedido.Entregado],
            pedido.Historial.Select(h => h.Estado));
        Assert.Throws<ReglaDeNegocioException>(() => pedido.Avanzar(null, null));
    }

    [Fact]
    public void El_taller_no_puede_saltarse_la_aprobacion_del_cliente()
    {
        var pedido = Crear();
        pedido.Avanzar(null, null);
        Assert.Throws<ReglaDeNegocioException>(() => pedido.Avanzar(null, null)); // falta el boceto
        pedido.Avanzar(null, "/uploads/x.png");
        Assert.Throws<ReglaDeNegocioException>(() => pedido.Avanzar(null, null));
        Assert.Equal(EstadoPedido.EsperandoAprobacion, pedido.Estado);
    }

    [Fact]
    public void Cancelar_devuelve_el_stock_solo_antes_de_producir()
    {
        var producto = new Producto { Nombre = "Taza", Descripcion = "x", Stock = 5 };
        producto.RetirarStock(3);
        var pedido = Crear(producto: producto);
        pedido.Cancelar(null);
        Assert.Equal(5, producto.Stock);

        var enProduccion = Crear();
        enProduccion.Avanzar(null, null);
        enProduccion.Avanzar(null, "/uploads/x.png");
        enProduccion.Aprobar();
        Assert.Throws<ReglaDeNegocioException>(() => enProduccion.Cancelar(null));
    }

    [Fact]
    public void No_vende_mas_de_lo_que_hay()
    {
        var producto = new Producto { Nombre = "Taza", Descripcion = "x", Stock = 2 };
        Assert.Throws<ReglaDeNegocioException>(() => producto.RetirarStock(3));
        Assert.Equal(2, producto.Stock);
    }

    [Theory]
    [InlineData("829-564-6128", "https://wa.me/18295646128?text=Hola%20%26%20chao")]
    [InlineData("+1 (829) 564-6128", "https://wa.me/18295646128?text=Hola%20%26%20chao")]
    public void Crea_enlaces_de_whatsapp(string telefono, string esperado) =>
        Assert.Equal(esperado, EnlaceWhatsapp.Crear(telefono, "Hola & chao"));
}
