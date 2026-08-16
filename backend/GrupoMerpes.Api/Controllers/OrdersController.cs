using GrupoMerpes.Api.Dtos.Orders;
using GrupoMerpes.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GrupoMerpes.Api.Controllers;

/// <summary>
/// [Authorize] a nivel de controller: los dos endpoints de pedidos exigen sesion.
/// El UserId se obtiene EXCLUSIVAMENTE del JWT (User.GetUserId()) -nunca del body
/// ni de un parametro de ruta- para que un usuario jamas pueda crear ni leer un
/// pedido a nombre de otro.
/// </summary>
[Authorize]
[ApiController]
[Route("api/orders")]
public class OrdersController : ControllerBase
{
    private readonly IOrderService _orderService;

    public OrdersController(IOrderService orderService)
    {
        _orderService = orderService;
    }

    [HttpPost]
    [ProducesResponseType(typeof(OrderResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CreateOrder([FromBody] CreateOrderRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var userId = User.GetUserId();
        if (userId is null)
        {
            return Unauthorized();
        }

        var result = await _orderService.CreateOrderAsync(userId.Value, request);

        if (!result.Succeeded)
        {
            // 404, no 400: "producto inexistente o inactivo" se trata igual que
            // "recurso no disponible para esta operacion" (ver docs/orders-api.md),
            // consistente con el mismo codigo que usa GET para no revelar pedidos
            // ajenos -aqui no hay informacion sensible que ocultar, es simplemente
            // el codigo semanticamente mas apropiado para "ese producto no esta
            // disponible ahora mismo".
            return Problem(
                statusCode: StatusCodes.Status404NotFound,
                title: "Uno o mas productos no existen o no estan disponibles.");
        }

        return CreatedAtAction(nameof(GetOrder), new { id = result.Response!.Id }, result.Response);
    }

    /// <summary>
    /// 404 (no 403) cuando el pedido pertenece a otro usuario: no se revela ni
    /// siquiera que el pedido existe. La consulta en OrderService ya filtra por
    /// UserId, asi que este caso es indistinguible de "el pedido no existe".
    /// </summary>
    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(OrderResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetOrder(Guid id)
    {
        var userId = User.GetUserId();
        if (userId is null)
        {
            return Unauthorized();
        }

        var order = await _orderService.GetOrderAsync(userId.Value, id);
        if (order is null)
        {
            return NotFound();
        }

        return Ok(order);
    }
}
