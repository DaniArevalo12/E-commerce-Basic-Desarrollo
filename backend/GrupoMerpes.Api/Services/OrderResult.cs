using GrupoMerpes.Api.Dtos.Orders;

namespace GrupoMerpes.Api.Services;

public enum OrderError
{
    None,

    /// <summary>
    /// Uno o mas productos del pedido no existen o estan inactivos. Se unifican en
    /// un solo error (en vez de "NotFound" e "Inactive" separados) porque desde la
    /// perspectiva del cliente el tratamiento es identico: la operacion completa se
    /// rechaza y el HTTP resultante es el mismo (404, ver docs/orders-api.md).
    /// </summary>
    ProductUnavailable
}

/// <summary>Mismo patron que AuthResult en Stage 3: resultado explicito para flujos de negocio esperados.</summary>
public class OrderResult
{
    public bool Succeeded { get; private init; }
    public OrderError Error { get; private init; } = OrderError.None;
    public OrderResponse? Response { get; private init; }

    public static OrderResult Success(OrderResponse response) => new()
    {
        Succeeded = true,
        Response = response
    };

    public static OrderResult Failure(OrderError error) => new()
    {
        Succeeded = false,
        Error = error
    };
}
