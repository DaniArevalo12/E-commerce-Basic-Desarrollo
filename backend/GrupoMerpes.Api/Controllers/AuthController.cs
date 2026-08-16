using System.IdentityModel.Tokens.Jwt;
using GrupoMerpes.Api.Dtos.Auth;
using GrupoMerpes.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GrupoMerpes.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    /// <summary>
    /// El controller solo recibe el request, valida ModelState, llama al servicio y
    /// traduce el resultado a HTTP. Toda la logica de negocio (email duplicado,
    /// hashing, verificacion, emision de JWT) vive en AuthService.
    /// </summary>
    [HttpPost("register")]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var result = await _authService.RegisterAsync(request);

        if (!result.Succeeded)
        {
            // 409: el email ya existe es un conflicto con el estado actual del
            // recurso (un usuario con ese email), no un input malformado (400).
            return Problem(
                statusCode: StatusCodes.Status409Conflict,
                title: "El email ya esta registrado.");
        }

        return CreatedAtAction(nameof(Me), null, result.Response);
    }

    [HttpPost("login")]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var result = await _authService.LoginAsync(request);

        if (!result.Succeeded)
        {
            return Problem(
                statusCode: StatusCodes.Status401Unauthorized,
                title: "Credenciales invalidas.");
        }

        return Ok(result.Response);
    }

    /// <summary>
    /// Endpoint temporal para validar la infraestructura de autenticacion de punta a
    /// punta (token emitido -> [Authorize] lo acepta -> claims legibles). Se
    /// reutilizara/ajustara en las siguientes etapas (por ejemplo, para el perfil
    /// del usuario autenticado en el carrito).
    /// </summary>
    [Authorize]
    [HttpGet("me")]
    [ProducesResponseType(typeof(UserResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Me()
    {
        var userIdClaim = User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
        if (userIdClaim is null || !Guid.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized();
        }

        var user = await _authService.GetByIdAsync(userId);
        if (user is null)
        {
            return Unauthorized();
        }

        return Ok(new UserResponse
        {
            Id = user.Id,
            Name = user.Name,
            Email = user.Email
        });
    }
}
