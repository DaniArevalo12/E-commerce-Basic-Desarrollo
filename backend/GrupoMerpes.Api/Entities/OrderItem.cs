namespace GrupoMerpes.Api.Entities;

public class OrderItem
{
    public Guid Id { get; set; }

    public Guid OrderId { get; set; }

    public Order Order { get; set; } = null!;

    public Guid ProductId { get; set; }

    public Product Product { get; set; } = null!;

    public int Quantity { get; set; }

    /// <summary>
    /// Precio del producto en el momento de la compra (snapshot). Se guarda por
    /// separado de Product.Price porque el precio del catalogo puede cambiar despues
    /// sin que eso deba alterar pedidos historicos ya facturados.
    /// </summary>
    public decimal UnitPrice { get; set; }

    /// <summary>
    /// Quantity * UnitPrice. Configurada en AppDbContext como columna calculada por
    /// PostgreSQL (GENERATED ALWAYS AS ... STORED), de modo que su correccion no
    /// depende de que el frontend (ni ningun otro cliente) la calcule bien.
    /// </summary>
    public decimal Subtotal { get; set; }
}
