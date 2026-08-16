using System.Net;
using System.Net.Http.Json;
using GrupoMerpes.Api.Data;
using GrupoMerpes.Api.Dtos.Products;
using GrupoMerpes.Api.Entities;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace GrupoMerpes.Api.Tests.Integration;

public class ProductsEndpointsTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _factory;
    private readonly HttpClient _client;

    public ProductsEndpointsTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
        _client = factory.CreateClient();
    }

    /// <summary>
    /// Inserta directamente en la base InMemory de esta instancia de factory
    /// (misma tecnica que CustomWebApplicationFactory usa para el DbContext),
    /// sin pasar por HTTP -no hay endpoint de creacion de productos en esta etapa.
    /// </summary>
    private async Task<Product> SeedProductAsync(bool isActive, decimal price = 99900m)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var product = new Product
        {
            Id = Guid.NewGuid(),
            Name = $"Producto {Guid.NewGuid():N}",
            Description = "Producto de prueba",
            Price = price,
            ImageUrl = "https://placehold.co/10x10",
            Stock = 10,
            IsActive = isActive,
            CreatedAtUtc = DateTime.UtcNow
        };

        db.Products.Add(product);
        await db.SaveChangesAsync();

        return product;
    }

    [Fact]
    public async Task GetProducts_responde_200()
    {
        var response = await _client.GetAsync("/api/products");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task GetProducts_no_requiere_autenticacion()
    {
        // Sin Authorization header -a proposito, el endpoint es publico.
        var response = await _client.GetAsync("/api/products");

        Assert.NotEqual(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task GetProducts_devuelve_el_producto_activo_con_precio_decimal_correcto()
    {
        var activo = await SeedProductAsync(isActive: true, price: 123456.78m);

        var products = await _client.GetFromJsonAsync<List<ProductResponse>>("/api/products");

        var encontrado = Assert.Single(products!, p => p.Id == activo.Id);
        Assert.Equal(123456.78m, encontrado.Price);
        Assert.True(encontrado.IsActive);
    }

    [Fact]
    public async Task GetProducts_NO_devuelve_productos_inactivos()
    {
        var inactivo = await SeedProductAsync(isActive: false);

        var products = await _client.GetFromJsonAsync<List<ProductResponse>>("/api/products");

        Assert.DoesNotContain(products!, p => p.Id == inactivo.Id);
    }

    [Fact]
    public async Task GetProducts_no_expone_propiedades_internas_ajenas_al_catalogo()
    {
        await SeedProductAsync(isActive: true);

        var response = await _client.GetAsync("/api/products");
        var body = await response.Content.ReadAsStringAsync();

        // Stock y CreatedAtUtc existen en la entidad pero no en ProductResponse: no
        // deben aparecer en el JSON. passwordHash tampoco deberia poder aparecer
        // nunca en este endpoint (verificacion de sanidad, es un catalogo de
        // productos, no de usuarios).
        Assert.DoesNotContain("stock", body, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("createdAtUtc", body, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("passwordHash", body, StringComparison.OrdinalIgnoreCase);
    }
}
