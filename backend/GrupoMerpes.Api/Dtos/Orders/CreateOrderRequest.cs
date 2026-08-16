using System.ComponentModel.DataAnnotations;

namespace GrupoMerpes.Api.Dtos.Orders;

public class CreateOrderRequest
{
    [Required]
    [MinLength(1, ErrorMessage = "El pedido debe tener al menos un producto.")]
    public List<CreateOrderItemRequest> Items { get; set; } = new();
}

/// <summary>
/// A proposito NO tiene UnitPrice/Subtotal/Total/UserId: el cliente nunca es
/// autoridad sobre el precio ni sobre a quien pertenece el pedido. Al no existir
/// esas propiedades en el DTO, el model binder de ASP.NET Core simplemente las
/// ignora si el cliente las envia -no hay nada que "limpiar" despues.
/// </summary>
public class CreateOrderItemRequest
{
    [Required]
    public Guid ProductId { get; set; }

    // Limite superior arbitrario pero documentado (100) para evitar abuso obvio
    // (pedidos con cantidades absurdas) sin necesitar una tabla de configuracion
    // para un solo numero en esta prueba.
    [Range(1, 100, ErrorMessage = "La cantidad debe estar entre 1 y 100.")]
    public int Quantity { get; set; }
}
