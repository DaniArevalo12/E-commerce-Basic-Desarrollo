namespace GrupoMerpes.Api.Dtos.Orders;

public class OrderItemResponse
{
    public Guid ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public int Quantity { get; set; }

    /// <summary>Snapshot historico (OrderItem.UnitPrice), nunca Product.Price actual.</summary>
    public decimal UnitPrice { get; set; }

    /// <summary>Viene de la columna calculada por PostgreSQL (Quantity * UnitPrice).</summary>
    public decimal Subtotal { get; set; }
}
