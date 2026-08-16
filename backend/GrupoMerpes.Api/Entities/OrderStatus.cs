namespace GrupoMerpes.Api.Entities;

/// <summary>
/// La prueba solo exige simular una compra (sin pagos reales), por lo que no existe
/// un flujo de estados complejo. Se modela igualmente como enum -en vez de un simple
/// booleano o string libre- para que el estado del pedido sea explicito y extensible
/// sin tener que tocar el esquema si mas adelante se necesita, por ejemplo, "Cancelled".
/// </summary>
public enum OrderStatus
{
    Pending = 0,
    Confirmed = 1,
    Cancelled = 2
}
