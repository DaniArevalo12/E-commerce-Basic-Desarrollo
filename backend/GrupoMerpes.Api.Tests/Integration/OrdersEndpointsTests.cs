using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using GrupoMerpes.Api.Data;
using GrupoMerpes.Api.Dtos.Auth;
using GrupoMerpes.Api.Dtos.Orders;
using GrupoMerpes.Api.Entities;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace GrupoMerpes.Api.Tests.Integration;

public class OrdersEndpointsTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _factory;
    private readonly HttpClient _client;

    public OrdersEndpointsTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
        _client = factory.CreateClient();
    }

    private async Task<Product> SeedProductAsync(bool isActive = true, decimal price = 99900m)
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

    private async Task UpdateProductPriceAsync(Guid productId, decimal newPrice)
    {
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var product = await db.Products.FindAsync(productId);
        product!.Price = newPrice;
        await db.SaveChangesAsync();
    }

    private async Task<(string Token, Guid UserId)> RegisterAndLoginAsync()
    {
        var email = $"{Guid.NewGuid():N}@merpes.test";

        var register = await _client.PostAsJsonAsync("/api/auth/register", new
        {
            name = "Compradora Orders",
            email,
            password = "PasswordSegura123"
        });

        var auth = await register.Content.ReadFromJsonAsync<AuthResponse>();
        return (auth!.Token, auth.User.Id);
    }

    private HttpClient AuthenticatedClient(string token)
    {
        var client = _factory.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return client;
    }

    // 1. POST sin JWT -> 401
    [Fact]
    public async Task CreateOrder_sin_token_devuelve_401()
    {
        var response = await _client.PostAsJsonAsync("/api/orders", new CreateOrderRequest());

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    // 2. POST con JWT valido -> 201
    [Fact]
    public async Task CreateOrder_con_token_valido_y_producto_activo_devuelve_201()
    {
        var (token, _) = await RegisterAndLoginAsync();
        var product = await SeedProductAsync();
        var client = AuthenticatedClient(token);

        var response = await client.PostAsJsonAsync("/api/orders", new CreateOrderRequest
        {
            Items = new() { new CreateOrderItemRequest { ProductId = product.Id, Quantity = 1 } }
        });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    // 3. GET sin JWT -> 401
    [Fact]
    public async Task GetOrder_sin_token_devuelve_401()
    {
        var response = await _client.GetAsync($"/api/orders/{Guid.NewGuid()}");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    // 4. GET pedido propio -> 200
    [Fact]
    public async Task GetOrder_propio_devuelve_200()
    {
        var (token, _) = await RegisterAndLoginAsync();
        var product = await SeedProductAsync();
        var client = AuthenticatedClient(token);

        var create = await client.PostAsJsonAsync("/api/orders", new CreateOrderRequest
        {
            Items = new() { new CreateOrderItemRequest { ProductId = product.Id, Quantity = 1 } }
        });
        var created = await create.Content.ReadFromJsonAsync<OrderResponse>();

        var response = await client.GetAsync($"/api/orders/{created!.Id}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    // 5. GET pedido de otro usuario -> 404 (16. ademas prueba que el propietario real es el del JWT)
    [Fact]
    public async Task GetOrder_de_otro_usuario_devuelve_404_y_no_revela_el_pedido()
    {
        var (tokenA, _) = await RegisterAndLoginAsync();
        var product = await SeedProductAsync();
        var clientA = AuthenticatedClient(tokenA);

        var create = await clientA.PostAsJsonAsync("/api/orders", new CreateOrderRequest
        {
            Items = new() { new CreateOrderItemRequest { ProductId = product.Id, Quantity = 1 } }
        });
        var orderA = await create.Content.ReadFromJsonAsync<OrderResponse>();

        var (tokenB, _) = await RegisterAndLoginAsync();
        var clientB = AuthenticatedClient(tokenB);

        var response = await clientB.GetAsync($"/api/orders/{orderA!.Id}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    // 6. Producto inexistente -> rechazo
    [Fact]
    public async Task CreateOrder_con_producto_inexistente_es_rechazado()
    {
        var (token, _) = await RegisterAndLoginAsync();
        var client = AuthenticatedClient(token);

        var response = await client.PostAsJsonAsync("/api/orders", new CreateOrderRequest
        {
            Items = new() { new CreateOrderItemRequest { ProductId = Guid.NewGuid(), Quantity = 1 } }
        });

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    // 7. Producto inactivo -> rechazo
    [Fact]
    public async Task CreateOrder_con_producto_inactivo_es_rechazado()
    {
        var (token, _) = await RegisterAndLoginAsync();
        var product = await SeedProductAsync(isActive: false);
        var client = AuthenticatedClient(token);

        var response = await client.PostAsJsonAsync("/api/orders", new CreateOrderRequest
        {
            Items = new() { new CreateOrderItemRequest { ProductId = product.Id, Quantity = 1 } }
        });

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    // 8. Quantity = 0 -> rechazo
    [Fact]
    public async Task CreateOrder_con_quantity_cero_es_rechazado()
    {
        var (token, _) = await RegisterAndLoginAsync();
        var product = await SeedProductAsync();
        var client = AuthenticatedClient(token);

        var response = await client.PostAsJsonAsync("/api/orders", new CreateOrderRequest
        {
            Items = new() { new CreateOrderItemRequest { ProductId = product.Id, Quantity = 0 } }
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    // 9. Quantity negativa -> rechazo
    [Fact]
    public async Task CreateOrder_con_quantity_negativa_es_rechazado()
    {
        var (token, _) = await RegisterAndLoginAsync();
        var product = await SeedProductAsync();
        var client = AuthenticatedClient(token);

        var response = await client.PostAsJsonAsync("/api/orders", new CreateOrderRequest
        {
            Items = new() { new CreateOrderItemRequest { ProductId = product.Id, Quantity = -3 } }
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    // 10. Items vacio -> rechazo
    [Fact]
    public async Task CreateOrder_con_items_vacio_es_rechazado()
    {
        var (token, _) = await RegisterAndLoginAsync();
        var client = AuthenticatedClient(token);

        var response = await client.PostAsJsonAsync("/api/orders", new CreateOrderRequest { Items = new() });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    // 11. Precio enviado por el cliente NO puede alterar el precio real
    [Fact]
    public async Task CreateOrder_ignora_cualquier_precio_manipulado_por_el_cliente()
    {
        var (token, _) = await RegisterAndLoginAsync();
        var product = await SeedProductAsync(price: 189900m);
        var client = AuthenticatedClient(token);

        // CreateOrderItemRequest no tiene UnitPrice: se envia manualmente como JSON
        // crudo para demostrar que, aunque el cliente lo intente, el campo no existe
        // en el contrato y por lo tanto no puede influir en nada.
        var payload = new
        {
            items = new[]
            {
                new { productId = product.Id, quantity = 1, unitPrice = 1m, subtotal = 1m, total = 1m }
            }
        };

        var response = await client.PostAsJsonAsync("/api/orders", payload);
        var order = await response.Content.ReadFromJsonAsync<OrderResponse>();

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Equal(189900m, order!.Items.Single().UnitPrice);
        Assert.Equal(189900m, order.Total);
    }

    // 12. UnitPrice del OrderItem proviene de Product.Price
    [Fact]
    public async Task CreateOrder_usa_Product_Price_real_como_UnitPrice()
    {
        var (token, _) = await RegisterAndLoginAsync();
        var product = await SeedProductAsync(price: 55500m);
        var client = AuthenticatedClient(token);

        var response = await client.PostAsJsonAsync("/api/orders", new CreateOrderRequest
        {
            Items = new() { new CreateOrderItemRequest { ProductId = product.Id, Quantity = 1 } }
        });
        var order = await response.Content.ReadFromJsonAsync<OrderResponse>();

        Assert.Equal(55500m, order!.Items.Single().UnitPrice);
    }

    // 13. Dos productos producen valores correctos (UnitPrice/Quantity por linea;
    // Subtotal es una columna GENERATED ALWAYS AS de PostgreSQL que el proveedor
    // InMemory no reproduce -esa parte especifica se verifica manualmente contra
    // PostgreSQL real, ver docs/orders-api.md "PostgreSQL behavior").
    // 14. Total correcto
    [Fact]
    public async Task CreateOrder_con_dos_productos_calcula_Total_correcto()
    {
        var (token, _) = await RegisterAndLoginAsync();
        var productA = await SeedProductAsync(price: 100000m);
        var productB = await SeedProductAsync(price: 25000m);
        var client = AuthenticatedClient(token);

        var response = await client.PostAsJsonAsync("/api/orders", new CreateOrderRequest
        {
            Items = new()
            {
                new CreateOrderItemRequest { ProductId = productA.Id, Quantity = 2 }, // 200.000
                new CreateOrderItemRequest { ProductId = productB.Id, Quantity = 3 }  // 75.000
            }
        });
        var order = await response.Content.ReadFromJsonAsync<OrderResponse>();

        Assert.Equal(2, order!.Items.Count);
        Assert.Equal(275000m, order.Total);
    }

    // Duplicados: mismo producto dos veces en el request se consolida en una sola linea
    [Fact]
    public async Task CreateOrder_consolida_productos_duplicados_en_una_sola_linea()
    {
        var (token, _) = await RegisterAndLoginAsync();
        var product = await SeedProductAsync(price: 10000m);
        var client = AuthenticatedClient(token);

        var response = await client.PostAsJsonAsync("/api/orders", new CreateOrderRequest
        {
            Items = new()
            {
                new CreateOrderItemRequest { ProductId = product.Id, Quantity = 2 },
                new CreateOrderItemRequest { ProductId = product.Id, Quantity = 3 }
            }
        });
        var order = await response.Content.ReadFromJsonAsync<OrderResponse>();

        var line = Assert.Single(order!.Items);
        Assert.Equal(5, line.Quantity);
        Assert.Equal(50000m, order.Total);
    }

    // 15. El pedido conserva el UnitPrice historico despues de que Product.Price cambie
    [Fact]
    public async Task GetOrder_conserva_el_precio_historico_tras_cambiar_Product_Price()
    {
        var (token, _) = await RegisterAndLoginAsync();
        var product = await SeedProductAsync(price: 189900m);
        var client = AuthenticatedClient(token);

        var create = await client.PostAsJsonAsync("/api/orders", new CreateOrderRequest
        {
            Items = new() { new CreateOrderItemRequest { ProductId = product.Id, Quantity = 1 } }
        });
        var created = await create.Content.ReadFromJsonAsync<OrderResponse>();

        await UpdateProductPriceAsync(product.Id, 209900m);

        var response = await client.GetAsync($"/api/orders/{created!.Id}");
        var order = await response.Content.ReadFromJsonAsync<OrderResponse>();

        Assert.Equal(189900m, order!.Items.Single().UnitPrice);
        Assert.Equal(189900m, order.Total);
    }

    // 16. El propietario del pedido es exactamente el usuario del JWT que lo creo
    [Fact]
    public async Task CreateOrder_asigna_como_propietario_al_usuario_del_JWT()
    {
        var (token, userId) = await RegisterAndLoginAsync();
        var product = await SeedProductAsync();
        var client = AuthenticatedClient(token);

        var create = await client.PostAsJsonAsync("/api/orders", new CreateOrderRequest
        {
            Items = new() { new CreateOrderItemRequest { ProductId = product.Id, Quantity = 1 } }
        });
        var created = await create.Content.ReadFromJsonAsync<OrderResponse>();

        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var persisted = await db.Orders.FindAsync(created!.Id);

        Assert.Equal(userId, persisted!.UserId);
    }
}
