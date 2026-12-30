using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Options;
using Surprint.Application;
using Surprint.Domain.Entidades;
using Surprint.Infrastructure;

namespace Surprint.Api;

public static class Endpoints
{
    private const long LimiteDeSubida = AlmacenLocal.TamanoMaximo + 64 * 1024;

    public static void MapearCuentas(this WebApplication app)
    {
        var auth = app.MapGroup("/api/auth").WithTags("Cuentas");
        auth.MapPost("/registro", async (RegistroDto datos, CuentasServicio s, HttpContext http, CancellationToken ct) =>
        {
            var usuario = await s.RegistrarAsync(datos, ct);
            await Sesion.IniciarAsync(http, usuario);
            return UsuarioDto.De(usuario);
        }).Validar<RegistroDto>().RequireRateLimiting(Politicas.Acceso);
        auth.MapPost("/entrar", async (LoginDto datos, CuentasServicio s, HttpContext http, CancellationToken ct) =>
        {
            var usuario = await s.EntrarAsync(datos, ct);
            await Sesion.IniciarAsync(http, usuario);
            return UsuarioDto.De(usuario);
        }).Validar<LoginDto>().RequireRateLimiting(Politicas.Acceso);
        auth.MapPost("/recuperar", async (RecuperarDto datos, CuentasServicio s, CancellationToken ct) =>
        {
            await s.PedirRecuperacionAsync(datos, ct);
            return Results.Accepted();
        }).Validar<RecuperarDto>().RequireRateLimiting(Politicas.Acceso);
        auth.MapPost("/restablecer", async (RestablecerDto datos, CuentasServicio s, CancellationToken ct) =>
        {
            await s.RestablecerClaveAsync(datos, ct);
            return Results.NoContent();
        }).Validar<RestablecerDto>().RequireRateLimiting(Politicas.Acceso);
        auth.MapPost("/salir", async (HttpContext http) =>
        {
            await http.SignOutAsync();
            return Results.NoContent();
        });
        auth.MapGet("/yo", async (ClaimsPrincipal yo, CuentasServicio s, CancellationToken ct) =>
            Results.Json(yo.Identity?.IsAuthenticated == true ? UsuarioDto.De(await s.ObtenerAsync(yo.IdUsuario(), ct)) : null));

        var perfil = app.MapGroup("/api/perfil").WithTags("Perfil").RequireAuthorization();
        perfil.MapPut("/", (PerfilDto datos, ClaimsPrincipal yo, CuentasServicio s, CancellationToken ct) =>
            s.ActualizarPerfilAsync(yo.IdUsuario(), datos, ct)).Validar<PerfilDto>();
        perfil.MapPost("/foto", async (IFormFile archivo, ClaimsPrincipal yo, CuentasServicio s, CancellationToken ct) =>
        {
            await using var foto = archivo.OpenReadStream();
            return await s.CambiarFotoAsync(yo.IdUsuario(), foto, ct);
        }).DisableAntiforgery().WithRequestSizeLimit(LimiteDeSubida);
        perfil.MapDelete("/foto", (ClaimsPrincipal yo, CuentasServicio s, CancellationToken ct) =>
            s.CambiarFotoAsync(yo.IdUsuario(), null, ct));
        perfil.MapPut("/clave", async (CambioClaveDto datos, ClaimsPrincipal yo, CuentasServicio s, HttpContext http, CancellationToken ct) =>
        {
            await Sesion.IniciarAsync(http, await s.CambiarClaveAsync(yo.IdUsuario(), datos, ct));
            return Results.NoContent();
        }).Validar<CambioClaveDto>().RequireRateLimiting(Politicas.Acceso);
    }

    public static void MapearTienda(this WebApplication app)
    {
        var tienda = app.MapGroup("/api").WithTags("Tienda");
        tienda.MapGet("/tienda", (IOptions<OpcionesTienda> o) => new
        {
            o.Value.Nombre,
            o.Value.Ciudad,
            o.Value.Direccion,
            o.Value.Horario,
            o.Value.Coordenadas,
            o.Value.Instagram,
            o.Value.Whatsapp,
            o.Value.MapaUrl,
            o.Value.PorcentajeItbis,
            EnlaceWhatsapp = EnlaceWhatsapp.Crear(o.Value.Whatsapp, $"Hola {o.Value.Nombre}, quiero hacer una consulta.")
        });
        tienda.MapGet("/categorias", (CatalogoServicio s, CancellationToken ct) => s.CategoriasAsync(ct));
        tienda.MapGet("/productos", (CatalogoServicio s, CancellationToken ct) => s.ProductosAsync(ct));
        tienda.MapGet("/productos/{id:int}", (int id, CatalogoServicio s, CancellationToken ct) => s.ProductoAsync(id, ct));

        tienda.MapGet("/productos/{id:int}/resenas", (int id, ResenasServicio s, CancellationToken ct) => s.DelProductoAsync(id, ct));
        tienda.MapGet("/resenas", (ResenasServicio s, CancellationToken ct) => s.RecientesAsync(ct));
        tienda.MapPut("/productos/{id:int}/resena", (int id, GuardarResenaDto datos, ClaimsPrincipal yo, ResenasServicio s, CancellationToken ct) =>
            s.GuardarAsync(id, yo.IdUsuario(), datos, ct)).Validar<GuardarResenaDto>().RequireAuthorization(Politicas.Cliente);
        tienda.MapDelete("/resenas/{id:int}", (int id, ClaimsPrincipal yo, ResenasServicio s, CancellationToken ct) =>
            s.EliminarAsync(id, yo.IsInRole(nameof(Rol.Administrador)) ? null : yo.IdUsuario(), ct)).RequireAuthorization();

        tienda.MapPost("/imagenes", async (IFormFile archivo, IAlmacenDeImagenes imagenes, CancellationToken ct) =>
        {
            await using var contenido = archivo.OpenReadStream();
            return new { Url = await imagenes.GuardarAsync(contenido, ct) };
        }).RequireAuthorization().DisableAntiforgery().WithRequestSizeLimit(LimiteDeSubida);

        tienda.MapGet("/facturas/{token:guid}", async (Guid token, PedidosServicio s, HttpContext http, CancellationToken ct) =>
        {
            var (nombre, pdf) = await s.FacturaAsync(token, ct);
            http.Response.Headers.ContentDisposition = $"inline; filename=\"{nombre}\"";
            http.Response.Headers.CacheControl = "private, no-store";
            return Results.Bytes(pdf, "application/pdf");
        });

        var pedidos = app.MapGroup("/api/pedidos").WithTags("Pedidos").RequireAuthorization(Politicas.Cliente);
        pedidos.MapGet("/", (ClaimsPrincipal yo, PedidosServicio s, CancellationToken ct) =>
            s.DelClienteAsync(yo.IdUsuario(), ct));
        pedidos.MapPost("/", (PedidoNuevoDto datos, ClaimsPrincipal yo, PedidosServicio s, CancellationToken ct) =>
            s.CrearAsync(yo.IdUsuario(), datos, ct)).Validar<PedidoNuevoDto>();
        pedidos.MapGet("/{codigo}", (string codigo, ClaimsPrincipal yo, PedidosServicio s, CancellationToken ct) =>
            s.ObtenerAsync(codigo, yo.IdUsuario(), ct));
        pedidos.MapPost("/{codigo}/aprobar", (string codigo, ClaimsPrincipal yo, PedidosServicio s, CancellationToken ct) =>
            s.AprobarAsync(codigo, yo.IdUsuario(), ct));
        pedidos.MapPost("/{codigo}/cambios", (string codigo, ComentarioDto datos, ClaimsPrincipal yo, PedidosServicio s, CancellationToken ct) =>
            s.PedirCambiosAsync(codigo, yo.IdUsuario(), datos.Comentario, ct)).Validar<ComentarioDto>();
        pedidos.MapPost("/{codigo}/cancelar", (string codigo, MotivoDto datos, ClaimsPrincipal yo, PedidosServicio s, CancellationToken ct) =>
            s.CancelarAsync(codigo, yo.IdUsuario(), datos.Motivo, ct)).Validar<MotivoDto>();
    }

    public static void MapearAdmin(this WebApplication app)
    {
        var admin = app.MapGroup("/api/admin").WithTags("Administración").RequireAuthorization(Politicas.Admin);
        admin.MapGet("/resumen", (PedidosServicio s, CancellationToken ct) => s.ResumenAsync(ct));

        admin.MapGet("/pedidos", (PedidosServicio s, CancellationToken ct) => s.TodosAsync(ct));
        admin.MapGet("/pedidos/{codigo}", (string codigo, PedidosServicio s, CancellationToken ct) => s.ObtenerAsync(codigo, null, ct));
        admin.MapPost("/pedidos/{codigo}/avanzar", (string codigo, AvanceDto datos, PedidosServicio s, CancellationToken ct) =>
            s.AvanzarAsync(codigo, datos, ct)).Validar<AvanceDto>();
        admin.MapPost("/pedidos/{codigo}/cancelar", (string codigo, MotivoDto datos, PedidosServicio s, CancellationToken ct) =>
            s.CancelarAsync(codigo, null, datos.Motivo, ct)).Validar<MotivoDto>();

        admin.MapGet("/tecnicas", (CatalogoServicio s, CancellationToken ct) => s.TecnicasAsync(ct));
        admin.MapPost("/productos", (GuardarProductoDto datos, CatalogoServicio s, CancellationToken ct) =>
            s.GuardarProductoAsync(null, datos, ct)).Validar<GuardarProductoDto>();
        admin.MapPut("/productos/{id:int}", (int id, GuardarProductoDto datos, CatalogoServicio s, CancellationToken ct) =>
            s.GuardarProductoAsync(id, datos, ct)).Validar<GuardarProductoDto>();
        admin.MapDelete("/productos/{id:int}", (int id, CatalogoServicio s, CancellationToken ct) => s.EliminarProductoAsync(id, ct));

        admin.MapPost("/categorias", (GuardarCategoriaDto datos, CatalogoServicio s, CancellationToken ct) =>
            s.GuardarCategoriaAsync(null, datos, ct)).Validar<GuardarCategoriaDto>();
        admin.MapPut("/categorias/{id:int}", (int id, GuardarCategoriaDto datos, CatalogoServicio s, CancellationToken ct) =>
            s.GuardarCategoriaAsync(id, datos, ct)).Validar<GuardarCategoriaDto>();
        admin.MapDelete("/categorias/{id:int}", (int id, CatalogoServicio s, CancellationToken ct) => s.EliminarCategoriaAsync(id, ct));

        admin.MapGet("/clientes", (PedidosServicio s, CancellationToken ct) => s.ClientesAsync(ct));
        admin.MapPut("/clientes/{id:int}/activo", (int id, bool activo, PedidosServicio s, CancellationToken ct) =>
            s.CambiarActivoAsync(id, activo, ct));
    }

    private static RouteHandlerBuilder WithRequestSizeLimit(this RouteHandlerBuilder ruta, long bytes) =>
        ruta.WithMetadata(new Microsoft.AspNetCore.Mvc.RequestSizeLimitAttribute(bytes));
}
