using GrupoMerpes.Api.Dtos.Orders;

namespace GrupoMerpes.Api.Services;

public interface IOrderService
{
    Task<OrderResult> CreateOrderAsync(Guid userId, CreateOrderRequest request);

    /// <summary>Null si el pedido no existe O si no pertenece a userId -mismo resultado para ambos casos (ver docs/orders-api.md).</summary>
    Task<OrderResponse?> GetOrderAsync(Guid userId, Guid orderId);
}
