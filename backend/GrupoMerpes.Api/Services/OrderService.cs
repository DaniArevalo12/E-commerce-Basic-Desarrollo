using GrupoMerpes.Api.Data;
using GrupoMerpes.Api.Dtos.Orders;
using GrupoMerpes.Api.Entities;
using Microsoft.EntityFrameworkCore;

namespace GrupoMerpes.Api.Services;

public class OrderService : IOrderService
{
    private readonly AppDbContext _db;

    public OrderService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<OrderResult> CreateOrderAsync(Guid userId, CreateOrderRequest request)
    {
        // Duplicados: "producto A x2" + "producto A x3" en el mismo request se
        // consolidan en "producto A x5" antes de crear los OrderItems, en vez de
        // crear dos lineas separadas o rechazar el pedido -es el comportamiento que
        // un usuario esperaria de un carrito real.
        var consolidated = request.Items
            .GroupBy(i => i.ProductId)
            .Select(g => new { ProductId = g.Key, Quantity = g.Sum(i => i.Quantity) })
            .ToList();

        var productIds = consolidated.Select(c => c.ProductId).ToList();

        var products = await _db.Products
            .AsNoTracking()
            .Where(p => productIds.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id);

        // El precio SIEMPRE se lee de PostgreSQL en este instante -nunca del
        // request- y lo mismo aplica a la existencia/estado del producto. Si falta
        // alguno o esta inactivo, se rechaza el pedido completo (sin pedidos
        // parciales): no se agrega nada al DbContext todavia, asi que no hay nada
        // que revertir.
        var allExistAndActive = consolidated.All(c =>
            products.TryGetValue(c.ProductId, out var product) && product.IsActive);

        if (!allExistAndActive)
        {
            return OrderResult.Failure(OrderError.ProductUnavailable);
        }

        var items = consolidated.Select(c => new OrderItem
        {
            Id = Guid.NewGuid(),
            ProductId = c.ProductId,
            Quantity = c.Quantity,
            UnitPrice = products[c.ProductId].Price // snapshot: precio real de BD, jamas el del cliente
        }).ToList();

        // Total = suma de (Quantity * UnitPrice) usando los MISMOS precios reales ya
        // leidos de PostgreSQL arriba -no es un segundo calculo independiente que
        // pueda desincronizarse, es la misma fuente de verdad sumada una vez.
        //
        // Se evaluo derivar Total releyendo la suma de OrderItems.Subtotal (la
        // columna GENERATED ALWAYS AS de PostgreSQL) despues de persistir, pero se
        // descarto: exigiria dos SaveChangesAsync + una transaccion explicita solo
        // para evitar una inconsistencia que aqui no puede ocurrir (Subtotal es una
        // funcion pura de Quantity x UnitPrice, ambos ya validados), y ademas el
        // proveedor InMemory usado en los tests de integracion no computa columnas
        // generadas -Total habria quedado en 0 en toda la suite de integracion.
        // Subtotal sigue siendo responsabilidad exclusiva de PostgreSQL (no se
        // asigna aqui); Total es un calculo distinto, hecho una sola vez.
        var total = items.Sum(i => i.Quantity * i.UnitPrice);

        var order = new Order
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Status = OrderStatus.Confirmed, // compra simulada: se confirma de inmediato, no hay pasarela de pago real
            CreatedAtUtc = DateTime.UtcNow,
            Total = total,
            Items = items
        };

        // Una sola escritura -> SaveChangesAsync ya es atomico por si mismo (igual
        // que en Stage 2), no se necesita una transaccion explicita para esto.
        _db.Orders.Add(order);
        await _db.SaveChangesAsync();

        var response = await GetOrderAsync(userId, order.Id)
            ?? throw new InvalidOperationException("El pedido recien creado deberia ser recuperable.");

        return OrderResult.Success(response);
    }

    public async Task<OrderResponse?> GetOrderAsync(Guid userId, Guid orderId)
    {
        // Ownership verificado DENTRO de la consulta (Id == orderId AND UserId ==
        // userId), no con un SingleOrDefault por Id seguido de una comprobacion en
        // memoria: asi un pedido ajeno jamas llega a materializarse, ni siquiera
        // momentaneamente.
        var order = await _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
                .ThenInclude(i => i.Product)
            .SingleOrDefaultAsync(o => o.Id == orderId && o.UserId == userId);

        if (order is null)
        {
            return null;
        }

        return new OrderResponse
        {
            Id = order.Id,
            Status = order.Status.ToString(),
            CreatedAtUtc = order.CreatedAtUtc,
            Total = order.Total,
            Items = order.Items.Select(i => new OrderItemResponse
            {
                ProductId = i.ProductId,
                ProductName = i.Product.Name,
                Quantity = i.Quantity,
                UnitPrice = i.UnitPrice,
                Subtotal = i.Subtotal
            }).ToList()
        };
    }
}
