using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using QuestPDF;
using QuestPDF.Infrastructure;
using Surprint.Application;
using Surprint.Infrastructure.Datos;

namespace Surprint.Infrastructure;

public static class Registro
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection servicios, IConfiguration config, string carpetaDeImagenes)
    {
        // Licencia gratuita para personas y empresas con ingresos menores a un millón de dólares al año.
        Settings.License = LicenseType.Community;

        servicios.Configure<OpcionesTienda>(config.GetSection("Tienda"));
        servicios.AddDbContext<SurprintDbContext>(o => o
            .UseSqlServer(config.GetConnectionString("Surprint"),
                sql => sql.UseQuerySplittingBehavior(QuerySplittingBehavior.SplitQuery))
            // Los pedidos ya cargan sin filtros sus productos retirados del catálogo.
            .ConfigureWarnings(w => w.Ignore(CoreEventId.PossibleIncorrectRequiredNavigationWithQueryFilterInteractionWarning)));
        servicios.AddScoped<IContexto>(s => s.GetRequiredService<SurprintDbContext>());
        servicios.AddSingleton<IHasherDeClaves, HasherDeClaves>();
        servicios.AddSingleton<IAlmacenDeImagenes>(new AlmacenLocal(carpetaDeImagenes));
        servicios.AddSingleton<IGeneradorDeFactura, FacturaPdf>();
        servicios.AddScoped<Semilla>();
        return servicios;
    }
}
