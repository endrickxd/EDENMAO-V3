using System.Collections.Concurrent;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Surprint.Application;
using Surprint.Domain.Entidades;
using Surprint.Infrastructure.Datos;

namespace Surprint.Tests;

public sealed class CorreosDePrueba : ICorreos
{
    public ConcurrentQueue<Correo> Enviados { get; } = new();
    public bool Disponible => true;
    public void Encolar(Correo correo) => Enviados.Enqueue(correo);

    public string[] Tokens(string para) =>
        [.. Enviados.Where(c => c.Para == para).Select(c => Regex.Match(c.Texto, "https://surprint.test/restablecer#(\\w+)").Groups[1].Value)];
}

public sealed class Aplicacion : WebApplicationFactory<Program>
{
    public const string Clave = "Prueba1234";
    public CorreosDePrueba Correos { get; } = new();
    private readonly SqliteConnection _conexion = new("DataSource=:memory:");
    private readonly string _carpeta = Path.Combine(Path.GetTempPath(), "surprint-tests-" + Guid.NewGuid().ToString("N"));

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        _conexion.Open();
        builder.UseEnvironment("Pruebas");
        builder.UseSetting("CarpetaDeImagenes", _carpeta);
        builder.UseSetting("IntentosDeAccesoPorMinuto", "1000");
        builder.UseSetting("Tienda:UrlPublica", "https://surprint.test");
        builder.ConfigureServices(s =>
        {
            s.AddSingleton<ICorreos>(Correos);
            s.RemoveAll<DbContextOptions<SurprintDbContext>>();
            s.RemoveAll<IDbContextOptionsConfiguration<SurprintDbContext>>();
            s.AddDbContext<SurprintDbContext>(o => o.UseSqlite(_conexion));
        });
    }

    public async Task PrepararAsync()
    {
        await using var ambito = Services.CreateAsyncScope();
        if (await ambito.ServiceProvider.GetRequiredService<SurprintDbContext>().Database.EnsureCreatedAsync())
            await ambito.ServiceProvider.GetRequiredService<Semilla>().SembrarAsync(Clave);
    }

    public HttpClient Anonimo() => CreateClient(new() { BaseAddress = new Uri("https://localhost") });

    public async Task<HttpClient> EntrarAsync(string usuario)
    {
        var http = Anonimo();
        var r = await http.PostAsJsonAsync("/api/auth/entrar", new { email = $"{usuario}@surprint.test", clave = Clave });
        r.EnsureSuccessStatusCode();
        return http;
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        _conexion.Dispose();
        if (Directory.Exists(_carpeta)) Directory.Delete(_carpeta, true);
    }
}

public class ApiTests(Aplicacion app) : IClassFixture<Aplicacion>, IAsyncLifetime
{
    private static readonly byte[] Png = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3];

    public Task InitializeAsync() => app.PrepararAsync();
    public Task DisposeAsync() => Task.CompletedTask;

    private static object Pedido(int productoId, int tecnicaId, int cantidad = 2, string? medida = null, Guid? clave = null) => new
    {
        claveSolicitud = clave ?? Guid.NewGuid(),
        telefono = "809-555-0101",
        direccion = "Calle 1, Barahona",
        lineas = new[] { new { productoId, tecnicaId, cantidad, color = "#FFFFFF", medida, texto = "Hola" } }
    };

    private static async Task<JsonElement> Json(HttpResponseMessage r)
    {
        var cuerpo = await r.Content.ReadAsStringAsync();
        Assert.True(r.IsSuccessStatusCode, $"{(int)r.StatusCode}: {cuerpo}");
        return JsonSerializer.Deserialize<JsonElement>(cuerpo);
    }

    private static async Task<JsonElement> Producto(HttpClient http, string nombre) =>
        (await http.GetFromJsonAsync<JsonElement>("/api/productos")).EnumerateArray()
        .First(p => p.GetProperty("nombre").GetString() == nombre);

    private static MultipartFormDataContent Archivo(byte[] bytes, string nombre)
    {
        var contenido = new ByteArrayContent(bytes);
        contenido.Headers.ContentType = new MediaTypeHeaderValue("image/png");
        return new MultipartFormDataContent { { contenido, "archivo", nombre } };
    }

    [Fact]
    public async Task El_registro_valida_y_abre_sesion()
    {
        var http = app.Anonimo();
        var malo = await http.PostAsJsonAsync("/api/auth/registro", new { nombre = "", apellido = "Paz", email = "no-es-correo", clave = "123" });
        Assert.Equal(HttpStatusCode.BadRequest, malo.StatusCode);
        var errores = (await malo.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errors");
        Assert.True(errores.TryGetProperty("Nombre", out _) && errores.TryGetProperty("Email", out _) && errores.TryGetProperty("Clave", out _));

        var datos = new { nombre = "Ana", apellido = "Paz", email = "Ana@Correo.com", clave = "segura123", rol = "Administrador" };
        var creado = await Json(await http.PostAsJsonAsync("/api/auth/registro", datos));
        Assert.Equal("ana@correo.com", creado.GetProperty("email").GetString());
        Assert.Equal("Cliente", creado.GetProperty("rol").GetString());
        Assert.DoesNotContain("password", creado.ToString(), StringComparison.OrdinalIgnoreCase);
        Assert.Equal("Ana", (await http.GetFromJsonAsync<JsonElement>("/api/auth/yo")).GetProperty("nombre").GetString());

        Assert.Equal(HttpStatusCode.Conflict, (await app.Anonimo().PostAsJsonAsync("/api/auth/registro", datos)).StatusCode);
    }

    [Fact]
    public async Task Una_clave_incorrecta_no_entra()
    {
        var r = await app.Anonimo().PostAsJsonAsync("/api/auth/entrar", new { email = "edward@surprint.test", clave = "otra12345" });
        Assert.Equal(HttpStatusCode.Unauthorized, r.StatusCode);
    }

    [Theory]
    [InlineData("/api/pedidos")]
    [InlineData("/api/admin/resumen")]
    [InlineData("/api/admin/clientes")]
    public async Task Sin_sesion_no_hay_acceso(string ruta) =>
        Assert.Equal(HttpStatusCode.Unauthorized, (await app.Anonimo().GetAsync(ruta)).StatusCode);

    [Fact]
    public async Task Un_cliente_no_entra_al_panel_ni_ve_pedidos_ajenos()
    {
        var edward = await app.EntrarAsync("edward");
        Assert.Equal(HttpStatusCode.Forbidden, (await edward.GetAsync("/api/admin/resumen")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await edward.GetAsync("/api/pedidos/SP-000001")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await edward.GetAsync("/api/pedidos/SP-000002")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await edward.PostAsync("/api/pedidos/SP-000002/aprobar", null)).StatusCode);
    }

    [Fact]
    public async Task Un_pedido_va_de_la_compra_a_la_entrega()
    {
        var cliente = await app.EntrarAsync("endrick");
        var admin = await app.EntrarAsync("admin");
        var taza = await Producto(cliente, "Taza de 11 oz");
        var id = taza.GetProperty("id").GetInt32();
        var tecnica = taza.GetProperty("tecnicas")[0].GetProperty("id").GetInt32();
        var stock = taza.GetProperty("stock").GetInt32();

        var pedido = await Json(await cliente.PostAsJsonAsync("/api/pedidos", Pedido(id, tecnica)));
        Assert.Equal(1062m, pedido.GetProperty("total").GetDecimal());
        Assert.Equal(stock - 2, (await Producto(cliente, "Taza de 11 oz")).GetProperty("stock").GetInt32());

        var ruta = $"/api/admin/pedidos/{pedido.GetProperty("codigo").GetString()}";
        await Json(await admin.PostAsJsonAsync($"{ruta}/avanzar", new { }));
        var sinBoceto = await admin.PostAsJsonAsync($"{ruta}/avanzar", new { });
        Assert.Equal(HttpStatusCode.Conflict, sinBoceto.StatusCode);

        var boceto = (await Json(await admin.PostAsync("/api/imagenes", Archivo(Png, "b.png")))).GetProperty("url").GetString();
        await Json(await admin.PostAsJsonAsync($"{ruta}/avanzar", new { pruebaUrl = boceto }));
        var aprobado = await Json(await cliente.PostAsync(ruta.Replace("/admin", "") + "/aprobar", null));
        Assert.Equal("EnProduccion", aprobado.GetProperty("estado").GetString());
        await Json(await admin.PostAsJsonAsync($"{ruta}/avanzar", new { nota = "Quedó genial" }));
        var fin = await Json(await admin.PostAsJsonAsync($"{ruta}/avanzar", new { }));
        Assert.Equal("Entregado", fin.GetProperty("estado").GetString());
        Assert.Equal(6, fin.GetProperty("historial").GetArrayLength());

        var facturaUrl = fin.GetProperty("facturaUrl").GetString()!;
        Assert.Contains(Uri.EscapeDataString("https://surprint.test" + facturaUrl), fin.GetProperty("whatsappCliente").GetString());
        var pdf = await app.Anonimo().GetAsync(facturaUrl);
        Assert.Equal("application/pdf", pdf.Content.Headers.ContentType!.MediaType);
        Assert.Equal("%PDF"u8.ToArray(), (await pdf.Content.ReadAsByteArrayAsync())[..4]);
        Assert.Equal(HttpStatusCode.NotFound, (await app.Anonimo().GetAsync($"/api/facturas/{Guid.NewGuid()}")).StatusCode);
    }

    [Fact]
    public async Task El_pedido_rechaza_datos_invalidos()
    {
        var cliente = await app.EntrarAsync("masuel");
        var magica = await Producto(cliente, "Taza mágica");
        var camiseta = await Producto(cliente, "Camiseta clásica");
        var tecnicaCamiseta = camiseta.GetProperty("tecnicas")[0].GetProperty("id").GetInt32();
        var idCamiseta = camiseta.GetProperty("id").GetInt32();

        Assert.Equal(HttpStatusCode.BadRequest, (await cliente.PostAsJsonAsync("/api/pedidos", new { telefono = "1", direccion = "", lineas = Array.Empty<object>() })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await cliente.PostAsJsonAsync("/api/pedidos", new { telefono = "809-555-0101", direccion = "x" })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await cliente.PostAsJsonAsync("/api/pedidos", Pedido(idCamiseta, tecnicaCamiseta, -1, "M"))).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await cliente.PostAsJsonAsync("/api/pedidos", Pedido(idCamiseta, tecnicaCamiseta, 1, "XXXL"))).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await cliente.PostAsJsonAsync("/api/pedidos", Pedido(idCamiseta, tecnicaCamiseta, 999, "M"))).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await cliente.PostAsJsonAsync("/api/pedidos", Pedido(magica.GetProperty("id").GetInt32(), tecnicaCamiseta))).StatusCode);
    }

    [Fact]
    public async Task El_perfil_se_edita_y_solo_acepta_imagenes_reales()
    {
        var http = app.Anonimo();
        await Json(await http.PostAsJsonAsync("/api/auth/registro", new { nombre = "Luz", apellido = "Mar", email = "luz@correo.com", clave = "segura123" }));

        var perfil = await Json(await http.PutAsJsonAsync("/api/perfil", new { nombre = "Luz", apellido = "Mar", telefono = "829-555-0199", direccion = "Barahona", genero = "Femenino" }));
        Assert.Equal("Femenino", perfil.GetProperty("genero").GetString());
        Assert.Equal(HttpStatusCode.BadRequest, (await http.PutAsJsonAsync("/api/perfil", new { nombre = "Luz", apellido = "Mar", telefono = "abc" })).StatusCode);

        Assert.Equal(HttpStatusCode.Conflict, (await http.PostAsync("/api/perfil/foto", Archivo("<script>"u8.ToArray(), "foto.png"))).StatusCode);
        var foto = (await Json(await http.PostAsync("/api/perfil/foto", Archivo(Png, "foto.html")))).GetProperty("fotoUrl").GetString()!;
        Assert.EndsWith(".png", foto);
        Assert.Equal(HttpStatusCode.OK, (await http.GetAsync(foto)).StatusCode);
    }

    [Fact]
    public async Task Cambiar_la_clave_o_desactivar_la_cuenta_cierra_las_otras_sesiones()
    {
        var uno = app.Anonimo();
        var datos = new { nombre = "Sol", apellido = "Ríos", email = "sol@correo.com", clave = "segura123" };
        var id = (await Json(await uno.PostAsJsonAsync("/api/auth/registro", datos))).GetProperty("id").GetInt32();
        var dos = app.Anonimo();
        await Json(await dos.PostAsJsonAsync("/api/auth/entrar", new { datos.email, datos.clave }));

        (await uno.PutAsJsonAsync("/api/perfil/clave", new { claveActual = "segura123", claveNueva = "nueva4567" })).EnsureSuccessStatusCode();
        Assert.Equal(HttpStatusCode.OK, (await uno.GetAsync("/api/pedidos")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await dos.GetAsync("/api/pedidos")).StatusCode);

        var admin = await app.EntrarAsync("admin");
        (await admin.PutAsync($"/api/admin/clientes/{id}/activo?activo=false", null)).EnsureSuccessStatusCode();
        Assert.Equal(HttpStatusCode.Unauthorized, (await uno.GetAsync("/api/pedidos")).StatusCode);
    }

    [Fact]
    public async Task Cinco_claves_malas_bloquean_la_cuenta()
    {
        var http = app.Anonimo();
        var datos = new { nombre = "Leo", apellido = "Cruz", email = "leo@correo.com", clave = "segura123" };
        await Json(await http.PostAsJsonAsync("/api/auth/registro", datos));
        for (var i = 1; i <= 4; i++)
            Assert.Equal(HttpStatusCode.Unauthorized, (await app.Anonimo().PostAsJsonAsync("/api/auth/entrar", new { datos.email, clave = "mala12345" })).StatusCode);
        Assert.Equal(HttpStatusCode.TooManyRequests, (await app.Anonimo().PostAsJsonAsync("/api/auth/entrar", new { datos.email, clave = "mala12345" })).StatusCode);
        Assert.Equal(HttpStatusCode.TooManyRequests, (await app.Anonimo().PostAsJsonAsync("/api/auth/entrar", new { datos.email, datos.clave })).StatusCode);
    }

    [Fact]
    public async Task La_clave_se_recupera_con_un_enlace_de_un_solo_uso()
    {
        var sesion = app.Anonimo();
        var datos = new { nombre = "Noa", apellido = "Luna", email = "noa@correo.com", clave = "segura123" };
        await Json(await sesion.PostAsJsonAsync("/api/auth/registro", datos));
        for (var i = 0; i < 5; i++) await app.Anonimo().PostAsJsonAsync("/api/auth/entrar", new { datos.email, clave = "mala12345" });

        var http = app.Anonimo();
        Assert.Equal(HttpStatusCode.Accepted, (await http.PostAsJsonAsync("/api/auth/recuperar", new { email = " NOA@correo.com " })).StatusCode);
        Assert.Equal(HttpStatusCode.Accepted, (await http.PostAsJsonAsync("/api/auth/recuperar", new { datos.email })).StatusCode);
        var token = Assert.Single(app.Correos.Tokens(datos.email));

        Assert.Equal(HttpStatusCode.BadRequest, (await http.PostAsJsonAsync("/api/auth/restablecer", new { token, claveNueva = "corta" })).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await http.PostAsJsonAsync("/api/auth/restablecer", new { token = "inventado", claveNueva = "nueva4567" })).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await http.PostAsJsonAsync("/api/auth/restablecer", new { token, claveNueva = "nueva4567" })).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await http.PostAsJsonAsync("/api/auth/restablecer", new { token, claveNueva = "otra45678" })).StatusCode);

        Assert.Equal(HttpStatusCode.Unauthorized, (await sesion.GetAsync("/api/pedidos")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await app.Anonimo().PostAsJsonAsync("/api/auth/entrar", new { datos.email, datos.clave })).StatusCode);
        await Json(await app.Anonimo().PostAsJsonAsync("/api/auth/entrar", new { datos.email, clave = "nueva4567" }));
    }

    [Fact]
    public async Task Recuperar_no_revela_si_el_correo_tiene_cuenta()
    {
        var http = app.Anonimo();
        Assert.Equal(HttpStatusCode.Accepted, (await http.PostAsJsonAsync("/api/auth/recuperar", new { email = "nadie@correo.com" })).StatusCode);
        Assert.Empty(app.Correos.Tokens("nadie@correo.com"));
        Assert.Equal(HttpStatusCode.BadRequest, (await http.PostAsJsonAsync("/api/auth/recuperar", new { email = "nadie" })).StatusCode);
    }

    [Fact]
    public void El_enlace_de_recuperacion_vence()
    {
        var ahora = new DateTime(2027, 1, 1, 12, 0, 0, DateTimeKind.Utc);
        var usuario = new Usuario { Email = "a@b.do", Nombre = "Ana", Apellido = "Paz" };
        usuario.PedirRecuperacion("huella", ahora);
        Assert.True(usuario.RecuperacionVigente(ahora.AddMinutes(29)));
        Assert.False(usuario.RecuperacionVigente(ahora.AddMinutes(30)));
        Assert.False(usuario.PuedePedirRecuperacion(ahora.AddSeconds(59)));
        Assert.True(usuario.PuedePedirRecuperacion(ahora.AddMinutes(1)));
        usuario.Activo = false;
        Assert.False(usuario.RecuperacionVigente(ahora));
        Assert.False(usuario.PuedePedirRecuperacion(ahora.AddHours(1)));
    }

    [Fact]
    public async Task Repetir_la_misma_solicitud_no_duplica_pedido_ni_factura()
    {
        var cliente = await app.EntrarAsync("edward");
        var taza = await Producto(cliente, "Taza alta de 17 oz");
        var cuerpo = Pedido(taza.GetProperty("id").GetInt32(), taza.GetProperty("tecnicas")[0].GetProperty("id").GetInt32(), 1);
        var antes = (await cliente.GetFromJsonAsync<JsonElement>("/api/pedidos")).GetArrayLength();
        var uno = await Json(await cliente.PostAsJsonAsync("/api/pedidos", cuerpo));
        var dos = await Json(await cliente.PostAsJsonAsync("/api/pedidos", cuerpo));
        Assert.Equal(uno.GetProperty("facturaNumero").GetString(), dos.GetProperty("facturaNumero").GetString());
        Assert.Equal(uno.GetProperty("facturaUrl").GetString(), dos.GetProperty("facturaUrl").GetString());
        Assert.Equal(antes + 1, (await cliente.GetFromJsonAsync<JsonElement>("/api/pedidos")).GetArrayLength());
        Assert.Equal(taza.GetProperty("stock").GetInt32() - 1, (await Producto(cliente, "Taza alta de 17 oz")).GetProperty("stock").GetInt32());
    }

    [Fact]
    public async Task Un_cliente_deja_una_sola_resena_por_producto()
    {
        var endrick = await app.EntrarAsync("endrick");
        var id = (await Producto(endrick, "Taza de 11 oz")).GetProperty("id").GetInt32();
        var ruta = $"/api/productos/{id}/resena";
        Assert.Equal(HttpStatusCode.Unauthorized, (await app.Anonimo().PutAsJsonAsync(ruta, new { estrellas = 5, comentario = "Me encantó mucho" })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await endrick.PutAsJsonAsync(ruta, new { estrellas = 6, comentario = "corto" })).StatusCode);
        (await endrick.PutAsJsonAsync(ruta, new { estrellas = 2, comentario = "Llegó con retraso" })).EnsureSuccessStatusCode();
        (await endrick.PutAsJsonAsync(ruta, new { estrellas = 4, comentario = "Lo resolvieron rápido" })).EnsureSuccessStatusCode();

        var resena = Assert.Single((await endrick.GetFromJsonAsync<JsonElement>($"/api/productos/{id}/resenas")).EnumerateArray());
        Assert.Equal(4, resena.GetProperty("estrellas").GetInt32());
        Assert.True(resena.GetProperty("compraVerificada").GetBoolean());
        Assert.Equal(4, (await Producto(endrick, "Taza de 11 oz")).GetProperty("calificacion").GetDouble());

        var borrar = $"/api/resenas/{resena.GetProperty("id").GetInt32()}";
        Assert.Equal(HttpStatusCode.NotFound, (await (await app.EntrarAsync("masuel")).DeleteAsync(borrar)).StatusCode);
        (await (await app.EntrarAsync("admin")).DeleteAsync(borrar)).EnsureSuccessStatusCode();
    }

    [Theory]
    [InlineData("Ana123", "ana@correo.com")]
    [InlineData("Ana", "ana@correo")]
    [InlineData("---", "ana@correo.com")]
    public async Task El_registro_rechaza_nombres_y_correos_mal_escritos(string nombre, string email) =>
        Assert.Equal(HttpStatusCode.BadRequest, (await app.Anonimo().PostAsJsonAsync("/api/auth/registro", new { nombre, apellido = "Paz", email, clave = "segura123" })).StatusCode);

    [Fact]
    public async Task El_administrador_gestiona_el_catalogo()
    {
        var admin = await app.EntrarAsync("admin");
        var datos = new { nombre = "Termo", descripcion = "Acero", precio = 900.50m, stock = 5, silueta = "Taza", colores = new[] { "#FFFFFF" }, medidas = Array.Empty<string>(), categoriaId = 2, tecnicaIds = Array.Empty<int>() };
        var creado = await Json(await admin.PostAsJsonAsync("/api/admin/productos", datos));
        Assert.Equal(900.50m, creado.GetProperty("precio").GetDecimal());
        Assert.Equal(HttpStatusCode.BadRequest, (await admin.PostAsJsonAsync("/api/admin/productos", datos with { precio = -1 })).StatusCode);

        var ruta = $"/api/admin/productos/{creado.GetProperty("id").GetInt32()}";
        Assert.Equal("Termo grande", (await Json(await admin.PutAsJsonAsync(ruta, datos with { nombre = "Termo grande" }))).GetProperty("nombre").GetString());
        (await admin.DeleteAsync(ruta)).EnsureSuccessStatusCode();
        Assert.Equal(HttpStatusCode.NotFound, (await admin.GetAsync(ruta.Replace("/admin", ""))).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await admin.DeleteAsync("/api/admin/categorias/1")).StatusCode);
        Assert.True((await admin.GetFromJsonAsync<JsonElement>("/api/admin/resumen")).GetProperty("ventasDelMes").GetDecimal() > 0);
        Assert.True((await admin.GetFromJsonAsync<JsonElement>("/api/admin/clientes")).GetArrayLength() >= 3);
    }
}
