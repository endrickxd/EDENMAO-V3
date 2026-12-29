using FluentValidation;
using Microsoft.Extensions.DependencyInjection;

namespace Surprint.Application;

public static class Registro
{
    public static IServiceCollection AddApplication(this IServiceCollection servicios) => servicios
        .AddScoped<CuentasServicio>()
        .AddScoped<CatalogoServicio>()
        .AddScoped<PedidosServicio>()
        .AddValidatorsFromAssembly(typeof(Registro).Assembly);
}
