using GrupoMerpes.Api.Entities;
using Microsoft.EntityFrameworkCore;

namespace GrupoMerpes.Api.Data;

/// <summary>
/// Datos iniciales del catalogo (los 3 productos que exige la prueba). Se aplican via
/// HasData en tiempo de migracion -no en tiempo de ejecucion- por lo que el seed es
/// determinista: se ejecuta una sola vez al aplicar la migracion y nunca duplica filas
/// en arranques posteriores de la aplicacion.
///
/// Ids y fecha de creacion son constantes fijas (no Guid.NewGuid() / DateTime.UtcNow)
/// porque HasData necesita valores estaticos conocidos en tiempo de diseno para poder
/// calcular el diff de la migracion de forma reproducible.
/// </summary>
public static class SeedData
{
    private static readonly DateTime SeedCreatedAtUtc = new(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);

    private static readonly Guid AriaHeadphonesId = Guid.Parse("8f14e1a0-0000-4000-8000-000000000001");
    private static readonly Guid NordicBackpackId = Guid.Parse("8f14e1a0-0000-4000-8000-000000000002");
    private static readonly Guid PulseWatchId = Guid.Parse("8f14e1a0-0000-4000-8000-000000000003");

    public static void Apply(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Product>().HasData(
            new Product
            {
                Id = AriaHeadphonesId,
                Name = "Audifonos Inalambricos Aria",
                Description = "Audifonos over-ear con cancelacion de ruido activa y 30 horas de bateria.",
                Price = 189900m,
                ImageUrl = "https://placehold.co/600x600/1E5F74/FFFFFF?text=Aria",
                Stock = 25,
                IsActive = true,
                CreatedAtUtc = SeedCreatedAtUtc
            },
            new Product
            {
                Id = NordicBackpackId,
                Name = "Mochila Urbana Nordic",
                Description = "Mochila impermeable con compartimento acolchado para portatil de hasta 15 pulgadas.",
                Price = 149900m,
                ImageUrl = "https://placehold.co/600x600/1E5F74/FFFFFF?text=Nordic",
                Stock = 40,
                IsActive = true,
                CreatedAtUtc = SeedCreatedAtUtc
            },
            new Product
            {
                Id = PulseWatchId,
                Name = "Smartwatch Pulse X",
                Description = "Reloj inteligente con monitor de ritmo cardiaco, GPS y autonomia de 7 dias.",
                Price = 349900m,
                ImageUrl = "https://placehold.co/600x600/1E5F74/FFFFFF?text=Pulse+X",
                Stock = 15,
                IsActive = true,
                CreatedAtUtc = SeedCreatedAtUtc
            }
        );
    }
}
