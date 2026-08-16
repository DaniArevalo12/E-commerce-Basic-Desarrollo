namespace GrupoMerpes.Api.Entities;

public class Product
{
    public Guid Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    /// <summary>
    /// Precio en pesos colombianos. Siempre decimal (nunca float/double) para evitar
    /// errores de redondeo binario en operaciones monetarias.
    /// </summary>
    public decimal Price { get; set; }

    public string ImageUrl { get; set; } = string.Empty;

    public int Stock { get; set; }

    public DateTime CreatedAtUtc { get; set; }

    /// <summary>
    /// Permite retirar un producto del catalogo sin eliminarlo fisicamente,
    /// preservando la integridad de los pedidos historicos que lo referencian.
    /// </summary>
    public bool IsActive { get; set; } = true;

    public ICollection<OrderItem> OrderItems { get; set; } = new List<OrderItem>();
}
