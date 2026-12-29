using System.Security.Claims;
using FluentValidation;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Surprint.Application;
using Surprint.Domain;
using Surprint.Domain.Entidades;

namespace Surprint.Api;

public static class Politicas
{
    public const string Admin = "admin";
    public const string Cliente = "cliente";
    public const string Acceso = "acceso";
}

public static class Sesion
{
    public const string Sello = "sello";

    public static int IdUsuario(this ClaimsPrincipal usuario) =>
        int.Parse(usuario.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public static Task IniciarAsync(HttpContext http, Usuario u) => http.SignInAsync(
        new ClaimsPrincipal(new ClaimsIdentity(
        [
            new(ClaimTypes.NameIdentifier, u.Id.ToString()),
            new(ClaimTypes.Role, u.Rol.ToString()),
            new(Sello, u.SelloSeguridad.ToString())
        ], CookieAuthenticationDefaults.AuthenticationScheme)),
        new AuthenticationProperties { IsPersistent = true });
}

/// <summary>Ejecuta el validador de FluentValidation del cuerpo antes de llegar al endpoint.</summary>
public class FiltroDeValidacion<T> : IEndpointFilter where T : class
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext c, EndpointFilterDelegate siguiente)
    {
        var validador = c.HttpContext.RequestServices.GetRequiredService<IValidator<T>>();
        var resultado = await validador.ValidateAsync(c.Arguments.OfType<T>().First(), c.HttpContext.RequestAborted);
        return resultado.IsValid
            ? await siguiente(c)
            : Results.ValidationProblem(resultado.ToDictionary(), title: "Revisa los datos marcados.");
    }
}

public static class ExtensionesDeRuta
{
    public static RouteHandlerBuilder Validar<T>(this RouteHandlerBuilder ruta) where T : class =>
        ruta.AddEndpointFilter<FiltroDeValidacion<T>>();
}

public class ManejadorDeErrores(IProblemDetailsService problemas, ILogger<ManejadorDeErrores> log) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext http, Exception error, CancellationToken ct)
    {
        var (codigo, titulo) = error switch
        {
            CredencialesException => (401, error.Message),
            NoEncontradoException => (404, error.Message),
            ReglaDeNegocioException => (409, error.Message),
            DbUpdateException => (409, "Alguien modificó estos datos al mismo tiempo. Inténtalo de nuevo."),
            BadHttpRequestException e => (e.StatusCode, "Los datos enviados no son válidos."),
            _ => (500, "Algo falló en el servidor. Inténtalo de nuevo en un momento.")
        };
        if (codigo == 500 || error is DbUpdateException) log.LogError(error, "Error al procesar {Ruta}", http.Request.Path);

        http.Response.StatusCode = codigo;
        return await problemas.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = http,
            ProblemDetails = new ProblemDetails { Status = codigo, Title = titulo }
        });
    }
}
