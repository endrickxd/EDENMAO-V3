namespace Surprint.Domain.Entidades;

public enum EstadoPedido { Recibido, EnDiseno, EsperandoAprobacion, EnProduccion, Listo, Entregado, Cancelado }

public class Pedido : Entidad
{
    public string Codigo { get; private set; } = "";
    public int ClienteId { get; private set; }
    public Usuario Cliente { get; private set; } = null!;
    public EstadoPedido Estado { get; private set; }
    public string Telefono { get; private set; } = "";
    public string Direccion { get; private set; } = "";
    public string? Notas { get; private set; }

    /// <summary>Boceto que el cliente debe aprobar antes de imprimir.</summary>
    public string? PruebaUrl { get; private set; }

    public decimal Subtotal { get; private set; }
    public decimal PorcentajeItbis { get; private set; }
    public decimal Itbis { get; private set; }
    public decimal Total { get; private set; }

    public List<LineaPedido> Lineas { get; private set; } = [];
    public List<CambioEstado> Historial { get; private set; } = [];
    public Factura Factura { get; private set; } = null!;

    private Pedido() { }

    public Pedido(string codigo, Usuario cliente, string telefono, string direccion, string? notas,
        IEnumerable<LineaPedido> lineas, decimal porcentajeItbis)
    {
        Lineas = [.. lineas];
        if (Lineas.Count == 0) throw new ReglaDeNegocioException("El pedido no tiene productos.");

        Codigo = codigo;
        ClienteId = cliente.Id;
        Cliente = cliente;
        Telefono = telefono;
        Direccion = direccion;
        Notas = notas;
        Subtotal = Lineas.Sum(l => l.Importe);
        PorcentajeItbis = porcentajeItbis;
        Itbis = Math.Round(Subtotal * porcentajeItbis / 100, 2, MidpointRounding.AwayFromZero);
        Total = Subtotal + Itbis;
        Factura = new Factura { Numero = codigo.Replace("SP-", "F-") };
        Registrar(EstadoPedido.Recibido, null);
    }

    public bool SePuedeCancelar =>
        Estado is EstadoPedido.Recibido or EstadoPedido.EnDiseno or EstadoPedido.EsperandoAprobacion;

    /// <summary>
    /// Siguiente paso que da el taller. Es null cuando le toca al cliente aprobar o el pedido terminó.
    /// </summary>
    public EstadoPedido? SiguientePasoDelTaller => Estado switch
    {
        EstadoPedido.Recibido => EstadoPedido.EnDiseno,
        EstadoPedido.EnDiseno => EstadoPedido.EsperandoAprobacion,
        EstadoPedido.EnProduccion => EstadoPedido.Listo,
        EstadoPedido.Listo => EstadoPedido.Entregado,
        _ => null
    };

    public void Avanzar(string? nota, string? pruebaUrl)
    {
        if (Estado == EstadoPedido.EsperandoAprobacion)
            throw new ReglaDeNegocioException("El cliente todavía debe aprobar el diseño.");
        var siguiente = SiguientePasoDelTaller
            ?? throw new ReglaDeNegocioException("Este pedido ya terminó.");

        if (siguiente == EstadoPedido.EsperandoAprobacion)
            PruebaUrl = pruebaUrl ?? throw new ReglaDeNegocioException("Sube el boceto que el cliente va a aprobar.");
        Registrar(siguiente, nota);
    }

    public void Aprobar()
    {
        ExigirAprobacionPendiente();
        Registrar(EstadoPedido.EnProduccion, "Diseño aprobado por el cliente.");
    }

    public void PedirCambios(string comentario)
    {
        ExigirAprobacionPendiente();
        Registrar(EstadoPedido.EnDiseno, $"Cambios solicitados: {comentario}");
    }

    public void Cancelar(string? motivo)
    {
        if (!SePuedeCancelar)
            throw new ReglaDeNegocioException("El pedido ya no se puede cancelar porque entró en producción.");
        foreach (var linea in Lineas) linea.Producto.Stock += linea.Cantidad;
        Registrar(EstadoPedido.Cancelado, motivo);
    }

    private void ExigirAprobacionPendiente()
    {
        if (Estado != EstadoPedido.EsperandoAprobacion)
            throw new ReglaDeNegocioException("Este pedido no tiene un diseño pendiente de aprobar.");
    }

    private void Registrar(EstadoPedido estado, string? nota)
    {
        Estado = estado;
        Historial.Add(new CambioEstado { Estado = estado, Nota = nota });
    }
}

/// <summary>Copia el nombre y los precios del momento: un cambio en el catálogo no altera pedidos viejos.</summary>
public class LineaPedido
{
    public int Id { get; set; }
    public int PedidoId { get; set; }
    public int ProductoId { get; set; }
    public Producto Producto { get; set; } = null!;
    public required string NombreProducto { get; set; }
    public string? NombreTecnica { get; set; }
    public decimal PrecioUnitario { get; set; }
    public int Cantidad { get; set; }
    public string? Color { get; set; }
    public string? Medida { get; set; }
    public string? Texto { get; set; }
    public string? DisenoUrl { get; set; }

    public decimal Importe => PrecioUnitario * Cantidad;
}

public class CambioEstado
{
    public int Id { get; set; }
    public int PedidoId { get; set; }
    public EstadoPedido Estado { get; set; }
    public string? Nota { get; set; }
    public DateTime Fecha { get; set; } = DateTime.UtcNow;
}

/// <summary>Comprobante interno, sin valor fiscal (no lleva NCF).</summary>
public class Factura
{
    public int Id { get; set; }
    public int PedidoId { get; set; }
    public required string Numero { get; set; }

    /// <summary>Forma parte del enlace público que se comparte por WhatsApp; no se puede adivinar.</summary>
    public Guid Token { get; set; } = Guid.NewGuid();
    public DateTime FechaEmision { get; set; } = DateTime.UtcNow;
}
