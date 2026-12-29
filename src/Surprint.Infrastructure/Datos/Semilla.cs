using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Surprint.Application;
using Surprint.Domain.Entidades;

namespace Surprint.Infrastructure.Datos;

/// <summary>Datos de demostración. Solo se ejecuta en desarrollo y sobre una base vacía.</summary>
public class Semilla(SurprintDbContext db, IHasherDeClaves hasher, IAlmacenDeImagenes imagenes, IOptions<OpcionesTienda> tienda)
{
    public async Task SembrarAsync(string clave)
    {
        if (await db.Usuarios.AnyAsync()) return;

        var admin = Persona("admin", "Administración", "SurPrint", clave, "809-555-0100", Rol.Administrador);
        var edward = Persona("edward", "Edward", "Vallejo", clave, "809-555-0101");
        var masuel = Persona("masuel", "Masuel", "M.", clave, "809-555-0102");
        var endrick = Persona("endrick", "Endrick", "Matos", clave, "809-555-0103");
        edward.FotoUrl = await FotoAsync("edward");
        masuel.FotoUrl = await FotoAsync("masuel");
        endrick.FotoUrl = await FotoAsync("endrick");
        db.Usuarios.AddRange(admin, edward, masuel, endrick);

        var productos = Catalogo();
        db.Categorias.AddRange(productos.Select(p => p.Categoria).Distinct());
        db.Productos.AddRange(productos);
        await db.SaveChangesAsync();

        await PedidosAsync(productos, edward, masuel, endrick);
    }

    private Usuario Persona(string usuario, string nombre, string apellido, string clave, string telefono, Rol rol = Rol.Cliente) => new()
    {
        Email = $"{usuario}@surprint.test",
        Nombre = nombre,
        Apellido = apellido,
        Telefono = telefono,
        Direccion = "Barahona, República Dominicana",
        Rol = rol,
        PasswordHash = hasher.Crear(clave)
    };

    private async Task<string> FotoAsync(string nombre)
    {
        await using var foto = typeof(Semilla).Assembly
            .GetManifestResourceStream($"Surprint.Infrastructure.Datos.Semilla.{nombre}.webp")!;
        return await imagenes.GuardarAsync(foto);
    }

    private static List<Producto> Catalogo()
    {
        var serigrafia = new Tecnica { Nombre = "Serigrafía", Descripcion = "Tinta directa. Ideal para cantidades grandes y pocos colores.", Precio = 100 };
        var dtf = new Tecnica { Nombre = "DTF a todo color", Descripcion = "Fotos y degradados sobre cualquier tela.", Precio = 200 };
        var bordado = new Tecnica { Nombre = "Bordado", Descripcion = "Hilo cosido, resistente y formal.", Precio = 250 };
        var sublimacion = new Tecnica { Nombre = "Sublimación", Descripcion = "El color queda dentro del material y no se despega.", Precio = 100 };
        var vinil = new Tecnica { Nombre = "Vinil", Descripcion = "Recorte de color sólido con bordes definidos.", Precio = 80 };
        var digital = new Tecnica { Nombre = "Impresión digital", Descripcion = "Todo color, desde una sola pieza.", Precio = 0 };
        var diseno = new Tecnica { Nombre = "Con diseño incluido", Descripcion = "Nuestro equipo crea el arte contigo.", Precio = 500 };

        var ropa = new Categoria { Nombre = "Camisetas y ropa", Descripcion = "Para equipos, eventos, negocios o para ti." };
        var tazas = new Categoria { Nombre = "Tazas", Descripcion = "Regalos que se usan todos los días." };
        var accesorios = new Categoria { Nombre = "Gorras y bolsos", Descripcion = "Tu marca fuera de la oficina." };
        var gran = new Categoria { Nombre = "Afiches y banners", Descripcion = "Para que te vean desde lejos." };
        var papel = new Categoria { Nombre = "Stickers y tarjetas", Descripcion = "Detalles que presentan tu negocio." };

        List<string> tallas = ["S", "M", "L", "XL", "2XL"];
        List<string> tela = ["#FFFFFF", "#17181C", "#2323D9", "#E4127B", "#FFD400", "#C8102E", "#1F7A4D"];
        List<string> blanco = ["#FFFFFF"];

        return
        [
            P("Camiseta clásica", "Algodón de corte recto. La base de casi todos nuestros pedidos.", 450, 120, Silueta.Camiseta, ropa, tela, tallas, serigrafia, dtf, vinil),
            P("Camiseta deportiva", "Tela ligera que seca rápido, para equipos y carreras.", 550, 80, Silueta.Camiseta, ropa, ["#FFFFFF", "#2323D9", "#C8102E", "#FFD400"], tallas, sublimacion, dtf),
            P("Camiseta infantil", "Algodón suave en tallas para niños.", 380, 60, Silueta.Camiseta, ropa, ["#FFFFFF", "#FFD400", "#E4127B", "#6EC1E4"], ["4", "6", "8", "10", "12"], dtf, vinil),
            P("Polo de uniforme", "Cuello tejido y tela transpirable para tu negocio.", 750, 90, Silueta.Polo, ropa, ["#FFFFFF", "#17181C", "#1B2A5C", "#C8102E"], tallas, bordado, serigrafia),
            P("Taza de 11 oz", "Cerámica brillante, apta para microondas.", 350, 150, Silueta.Taza, tazas, ["#FFFFFF", "#FFD400", "#2323D9"], [], sublimacion),
            P("Taza alta de 17 oz", "Forma cónica con más espacio para tu diseño.", 480, 40, Silueta.TazaAlta, tazas, ["#FFFFFF", "#F26A3D", "#17181C"], [], sublimacion, vinil),
            P("Taza mágica", "Negra en frío. Con el café caliente aparece tu imagen.", 550, 8, Silueta.Taza, tazas, ["#17181C"], [], sublimacion),
            P("Gorra ajustable", "Visera curva y cierre regulable.", 500, 70, Silueta.Gorra, accesorios, ["#17181C", "#FFFFFF", "#1B2A5C", "#C8102E"], [], bordado, vinil),
            P("Bolso de tela", "Lona resistente para ferias, tiendas y regalos.", 400, 65, Silueta.Bolso, accesorios, ["#F1E9D8", "#17181C", "#FFFFFF"], [], serigrafia, dtf),
            P("Afiche", "Papel fotográfico brillante o mate.", 250, 200, Silueta.Afiche, gran, blanco, ["11 x 17 pulg", "18 x 24 pulg", "24 x 36 pulg"], digital, diseno),
            P("Banner de lona", "Lona para exterior con ojales incluidos.", 900, 50, Silueta.Banner, gran, blanco, ["3 x 2 pies", "4 x 3 pies", "6 x 3 pies"], digital, diseno),
            P("Stickers troquelados", "Vinil resistente al agua. Paquete de 25.", 400, 100, Silueta.Sticker, papel, ["#FFFFFF", "#FFD400", "#E4127B"], ["2 pulg", "3 pulg", "4 pulg"], digital, diseno),
            P("Tarjetas de presentación", "Cartulina gruesa a dos caras. Paquete de 100.", 800, 100, Silueta.Tarjeta, papel, ["#FFFFFF", "#17181C", "#2323D9"], [], digital, diseno),
        ];

        static Producto P(string nombre, string descripcion, decimal precio, int stock, Silueta silueta, Categoria categoria,
            List<string> colores, List<string> medidas, params List<Tecnica> tecnicas) => new()
            {
                Nombre = nombre,
                Descripcion = descripcion,
                Precio = precio,
                Stock = stock,
                Silueta = silueta,
                Categoria = categoria,
                Colores = [.. colores],
                Medidas = [.. medidas],
                Tecnicas = tecnicas
            };
    }

    private async Task PedidosAsync(List<Producto> p, Usuario edward, Usuario masuel, Usuario endrick)
    {
        var boceto = await FotoAsync("boceto");
        var numero = 0;

        Crear(edward, 3, L(p[3], 12, "#1B2A5C", "L", "Barahona FC"), L(p[7], 12, "#1B2A5C", null, "BFC"));
        Crear(masuel, 2, L(p[0], 2, "#17181C", "M", "Aventura"));
        Crear(endrick, 6, L(p[4], 4, "#FFFFFF", null, "Feliz día"));
        Crear(endrick, 0, L(p[9], 3, "#FFFFFF", "18 x 24 pulg", "Gran apertura"));
        await db.SaveChangesAsync();

        void Crear(Usuario cliente, int pasos, params LineaPedido[] lineas)
        {
            var pedido = new Pedido($"SP-{++numero:D6}", cliente, cliente.Telefono!, cliente.Direccion!, null, lineas, tienda.Value.PorcentajeItbis);
            for (var i = 0; i < pasos && pedido.Estado != EstadoPedido.Entregado; i++)
            {
                if (pedido.Estado == EstadoPedido.EsperandoAprobacion) pedido.Aprobar();
                else pedido.Avanzar(null, boceto);
            }
            db.Pedidos.Add(pedido);
        }

        static LineaPedido L(Producto producto, int cantidad, string color, string? medida, string texto)
        {
            producto.RetirarStock(cantidad);
            var tecnica = producto.Tecnicas[0];
            return new LineaPedido
            {
                Producto = producto,
                NombreProducto = producto.Nombre,
                NombreTecnica = tecnica.Nombre,
                PrecioUnitario = producto.Precio + tecnica.Precio,
                Cantidad = cantidad,
                Color = color,
                Medida = medida,
                Texto = texto
            };
        }
    }
}
