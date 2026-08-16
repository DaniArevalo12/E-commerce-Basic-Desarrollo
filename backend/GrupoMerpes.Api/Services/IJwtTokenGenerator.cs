using GrupoMerpes.Api.Entities;

namespace GrupoMerpes.Api.Services;

public interface IJwtTokenGenerator
{
    (string Token, DateTime ExpiresAt) GenerateToken(AppUser user);
}
