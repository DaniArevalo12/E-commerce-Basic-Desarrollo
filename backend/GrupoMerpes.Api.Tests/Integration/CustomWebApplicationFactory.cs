using GrupoMerpes.Api.Data;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace GrupoMerpes.Api.Tests.Integration;

/// <summary>
/// Host de pruebas que reemplaza AppDbContext (Npgsql, apuntando a la base real de
/// desarrollo) por una base InMemory unica por instancia de factory. Los tests de
/// integracion NUNCA tocan la base PostgreSQL real -no se necesita Testcontainers
/// ni Docker para correr "dotnet test": eso seria complejidad desproporcionada para
/// lo que esta etapa necesita validar (el pipeline HTTP completo de autenticacion).
///
/// Lo que esta estrategia NO cubre (comportamiento especifico de PostgreSQL, como la
/// columna calculada Subtotal o los DeleteBehavior.Restrict) ya se valido de forma
/// manual contra un contenedor Postgres real en Stage 2 y no es objeto de esta etapa.
/// </summary>
public class CustomWebApplicationFactory : WebApplicationFactory<Program>
{
    public readonly string DatabaseName = $"auth-tests-{Guid.NewGuid()}";

    public CustomWebApplicationFactory()
    {
        // Program.cs lee builder.Configuration de forma sincrona (para armar
        // TokenValidationParameters) ANTES de que WebApplicationFactory pueda
        // inyectar overrides via ConfigureAppConfiguration -esos solo se fusionan
        // en el momento de builder.Build(), demasiado tarde para ese codigo.
        // Las variables de entorno, en cambio, ya estan presentes en el proceso
        // desde antes de que Program.cs arranque -es exactamente el mismo mecanismo
        // (Jwt__Key, doble guion bajo) que usa Docker Compose en produccion, asi
        // que este test tambien verifica ese camino real de configuracion.
        Environment.SetEnvironmentVariable("Jwt__Key", "integration-test-signing-key-at-least-32-characters-long");
        Environment.SetEnvironmentVariable("Jwt__Issuer", "GrupoMerpes.Api.Tests");
        Environment.SetEnvironmentVariable("Jwt__Audience", "GrupoMerpes.Mobile.Tests");
        Environment.SetEnvironmentVariable("Jwt__ExpiresMinutes", "120");
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");

        builder.ConfigureServices(services =>
        {
            var dbContextDescriptor = services.SingleOrDefault(
                d => d.ServiceType == typeof(DbContextOptions<AppDbContext>));
            if (dbContextDescriptor is not null)
            {
                services.Remove(dbContextDescriptor);
            }

            services.AddDbContext<AppDbContext>(options =>
                options.UseInMemoryDatabase(DatabaseName));
        });
    }
}
