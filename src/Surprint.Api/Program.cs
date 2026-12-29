using System.Security.Claims;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;
using Scalar.AspNetCore;
using Serilog;
using Surprint.Api;
using Surprint.Application;
using Surprint.Domain.Entidades;
using Surprint.Infrastructure;
using Surprint.Infrastructure.Datos;

var builder = WebApplication.CreateBuilder(args);
var carpetaDeImagenes = Path.GetFullPath(
    builder.Configuration["CarpetaDeImagenes"] ?? Path.Combine(builder.Environment.ContentRootPath, "App_Data", "uploads"));
Directory.CreateDirectory(carpetaDeImagenes);

builder.Services.AddSerilog(c => c.ReadFrom.Configuration(builder.Configuration).WriteTo.Console());
builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration, carpetaDeImagenes);
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<ManejadorDeErrores>();
builder.Services.AddOpenApi();
builder.Services.ConfigureHttpJsonOptions(o => o.SerializerOptions.Converters.Add(new JsonStringEnumConverter(allowIntegerValues: false)));

builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme).AddCookie(o =>
{
    o.Cookie.Name = "surprint";
    o.Cookie.HttpOnly = true;
    // Strict impide que otro sitio use la sesión: es la defensa contra CSRF.
    o.Cookie.SameSite = SameSiteMode.Strict;
    o.Cookie.SecurePolicy = builder.Environment.IsDevelopment() ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
    o.ExpireTimeSpan = TimeSpan.FromDays(7);
    o.Events.OnRedirectToLogin = c => Responder(c.Response, 401);
    o.Events.OnRedirectToAccessDenied = c => Responder(c.Response, 403);
    o.Events.OnValidatePrincipal = ValidarSesionAsync;

    static Task Responder(HttpResponse r, int codigo) { r.StatusCode = codigo; return Task.CompletedTask; }
});
builder.Services.AddAuthorizationBuilder()
    .AddPolicy(Politicas.Admin, p => p.RequireRole(nameof(Rol.Administrador)))
    .AddPolicy(Politicas.Cliente, p => p.RequireRole(nameof(Rol.Cliente)));

builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = 429;
    var intentos = builder.Configuration.GetValue("IntentosDeAccesoPorMinuto", 10);
    o.AddPolicy(Politicas.Acceso, http => RateLimitPartition.GetFixedWindowLimiter(
        http.Connection.RemoteIpAddress?.ToString() ?? "desconocida",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = intentos, Window = TimeSpan.FromMinutes(1) }));
});

var app = builder.Build();

app.UseExceptionHandler();
app.UseStatusCodePages();
app.Use((http, siguiente) =>
{
    http.Response.Headers.XContentTypeOptions = "nosniff";
    http.Response.Headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
    http.Response.Headers.XFrameOptions = "DENY";
    return siguiente();
});
if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
    app.UseHttpsRedirection();
}

app.UseDefaultFiles();
app.UseStaticFiles();
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(carpetaDeImagenes),
    RequestPath = "/uploads",
    OnPrepareResponse = c => c.Context.Response.Headers.CacheControl = "public,max-age=31536000,immutable"
});
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference("/api/docs");

    await using var ambito = app.Services.CreateAsyncScope();
    await ambito.ServiceProvider.GetRequiredService<SurprintDbContext>().Database.MigrateAsync();
    if (builder.Configuration["Semilla:Clave"] is { Length: > 0 } clave)
        await ambito.ServiceProvider.GetRequiredService<Semilla>().SembrarAsync(clave);
}

app.MapearCuentas();
app.MapearTienda();
app.MapearAdmin();
app.Map("/api/{**resto}", () => Results.NotFound());
app.MapFallbackToFile("index.html");

app.Run();

// Una cuenta desactivada, o una contraseña cambiada, cierra las sesiones que ya estaban abiertas.
static async Task ValidarSesionAsync(CookieValidatePrincipalContext c)
{
    var db = c.HttpContext.RequestServices.GetRequiredService<IContexto>();
    var id = c.Principal!.IdUsuario();
    var sello = c.Principal!.FindFirstValue(Sesion.Sello);
    var usuario = await db.Usuarios.AsNoTracking().FirstOrDefaultAsync(u => u.Id == id);
    if (usuario is { Activo: true } && usuario.SelloSeguridad.ToString() == sello) return;
    c.RejectPrincipal();
    await c.HttpContext.SignOutAsync();
}

public partial class Program;
