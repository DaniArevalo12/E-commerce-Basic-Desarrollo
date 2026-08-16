using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace GrupoMerpes.Api.Services;

/// <summary>
/// Unico lugar que sabe como leer el id de usuario del JWT (claim "sub"). Antes de
/// esta etapa AuthController.Me() lo leia inline; se extrajo aqui porque
/// OrdersController necesita exactamente la misma logica y no debia duplicarse.
/// </summary>
public static class ClaimsPrincipalExtensions
{
    public static Guid? GetUserId(this ClaimsPrincipal user)
    {
        var claim = user.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
        return Guid.TryParse(claim, out var userId) ? userId : null;
    }
}
