namespace GrupoMerpes.Api.Entities;

public class Order
{
    public Guid Id { get; set; }

    public Guid UserId { get; set; }

    public AppUser User { get; set; } = null!;

    /// <summary>
    /// Suma de los subtotales de los OrderItems. Se recalcula en el servidor al crear
    /// el pedido (Stage de Orders) - nunca se confia en un total enviado por el cliente.
    /// </summary>
    public decimal Total { get; set; }

    public OrderStatus Status { get; set; } = OrderStatus.Pending;

    public DateTime CreatedAtUtc { get; set; }

    public ICollection<OrderItem> Items { get; set; } = new List<OrderItem>();
}
