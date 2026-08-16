using GrupoMerpes.Api.Data;
using GrupoMerpes.Api.Entities;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace GrupoMerpes.Api.Tests;

/// <summary>
/// Tests de persistencia para Stage 2 (dominio + EF Core), usando el proveedor
/// InMemory para que sean rapidos y no dependan de Docker/PostgreSQL en CI.
///
/// Lo que InMemory NO puede validar (columna calculada Subtotal, DeleteBehavior
/// Restrict/Cascade reales, tipo numeric(12,2) a nivel de columna) ya se verifico
/// de forma manual contra PostgreSQL real durante esta misma etapa -ver
/// "PostgreSQL validation" en el reporte de Stage 2- por lo que no se duplica aqui
/// con un mock que daria una falsa sensacion de cobertura.
/// </summary>
public class AppDbContextTests
{
    private static AppDbContext CreateContext(string dbName) =>
        new(new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(dbName)
            .Options);

    [Fact]
    public void Modelo_compila_y_expone_los_cuatro_DbSets()
    {
        using var context = CreateContext(nameof(Modelo_compila_y_expone_los_cuatro_DbSets));

        Assert.NotNull(context.Users);
        Assert.NotNull(context.Products);
        Assert.NotNull(context.Orders);
        Assert.NotNull(context.OrderItems);
    }

    [Fact]
    public void Product_Price_es_decimal_no_float_ni_double()
    {
        var priceProperty = typeof(Product).GetProperty(nameof(Product.Price))!;

        Assert.Equal(typeof(decimal), priceProperty.PropertyType);
    }

    /// <summary>
    /// El proveedor InMemory de EF Core 6.x no aplica indices unicos alternativos
    /// (solo primary keys), asi que un round-trip de guardado aqui no probaria nada
    /// real. En su lugar se valida directamente el METADATO del modelo -que Email
    /// este configurado como indice unico en el Fluent API de AppDbContext-, que es
    /// lo que realmente podemos regresionar en este codigo. La aplicacion efectiva
    /// del constraint contra PostgreSQL real ya se verifico en esta misma etapa
    /// (INSERT de email duplicado -> ERROR de PostgreSQL, ver Stage 2 Result).
    /// </summary>
    [Fact]
    public void Users_Email_esta_configurado_como_indice_unico_en_el_modelo()
    {
        using var context = CreateContext(nameof(Users_Email_esta_configurado_como_indice_unico_en_el_modelo));

        var emailIndex = context.Model
            .FindEntityType(typeof(AppUser))!
            .GetIndexes()
            .Single(ix => ix.Properties.Single().Name == nameof(AppUser.Email));

        Assert.True(emailIndex.IsUnique);
    }

    [Fact]
    public void Order_User_y_OrderItem_Product_navegan_correctamente_tras_recargar()
    {
        var dbName = nameof(Order_User_y_OrderItem_Product_navegan_correctamente_tras_recargar);
        var userId = Guid.NewGuid();
        var productId = Guid.NewGuid();
        var orderId = Guid.NewGuid();

        using (var context = CreateContext(dbName))
        {
            context.Users.Add(new AppUser
            {
                Id = userId,
                Name = "Compradora Demo",
                Email = "compradora@merpes.test",
                PasswordHash = "hash",
                CreatedAtUtc = DateTime.UtcNow
            });

            context.Products.Add(new Product
            {
                Id = productId,
                Name = "Producto de prueba",
                Description = "Solo para el test de navegacion",
                Price = 10000m,
                ImageUrl = "https://placehold.co/10x10",
                Stock = 5,
                IsActive = true,
                CreatedAtUtc = DateTime.UtcNow
            });

            context.Orders.Add(new Order
            {
                Id = orderId,
                UserId = userId,
                Total = 20000m,
                Status = OrderStatus.Confirmed,
                CreatedAtUtc = DateTime.UtcNow,
                Items = new List<OrderItem>
                {
                    new()
                    {
                        Id = Guid.NewGuid(),
                        OrderId = orderId,
                        ProductId = productId,
                        Quantity = 2,
                        UnitPrice = 10000m
                    }
                }
            });

            context.SaveChanges();
        }

        using (var context = CreateContext(dbName))
        {
            var order = context.Orders
                .Include(o => o.User)
                .Include(o => o.Items)
                    .ThenInclude(i => i.Product)
                .Single(o => o.Id == orderId);

            Assert.Equal("Compradora Demo", order.User.Name);
            Assert.Single(order.Items);
            Assert.Equal("Producto de prueba", order.Items.Single().Product.Name);
        }
    }
}
