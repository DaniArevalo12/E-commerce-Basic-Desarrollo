namespace GrupoMerpes.Api.Dtos.Auth;

/// <summary>
/// Nunca incluye PasswordHash. Es intencional que este DTO exista por separado de
/// AppUser: la entidad EF nunca se serializa directamente como respuesta HTTP.
/// </summary>
public class UserResponse
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
}
