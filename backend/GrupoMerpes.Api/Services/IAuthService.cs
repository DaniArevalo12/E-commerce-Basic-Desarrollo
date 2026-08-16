using GrupoMerpes.Api.Dtos.Auth;
using GrupoMerpes.Api.Entities;

namespace GrupoMerpes.Api.Services;

public interface IAuthService
{
    Task<AuthResult> RegisterAsync(RegisterRequest request);

    Task<AuthResult> LoginAsync(LoginRequest request);

    Task<AppUser?> GetByIdAsync(Guid userId);
}
