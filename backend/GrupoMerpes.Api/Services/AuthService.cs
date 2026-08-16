using GrupoMerpes.Api.Data;
using GrupoMerpes.Api.Dtos.Auth;
using GrupoMerpes.Api.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace GrupoMerpes.Api.Services;

public class AuthService : IAuthService
{
    private readonly AppDbContext _db;
    private readonly IPasswordHasher<AppUser> _passwordHasher;
    private readonly IJwtTokenGenerator _jwtTokenGenerator;

    public AuthService(
        AppDbContext db,
        IPasswordHasher<AppUser> passwordHasher,
        IJwtTokenGenerator jwtTokenGenerator)
    {
        _db = db;
        _passwordHasher = passwordHasher;
        _jwtTokenGenerator = jwtTokenGenerator;
    }

    public async Task<AuthResult> RegisterAsync(RegisterRequest request)
    {
        var normalizedEmail = NormalizeEmail(request.Email);

        var emailExists = await _db.Users.AnyAsync(u => u.Email == normalizedEmail);
        if (emailExists)
        {
            return AuthResult.Failure(AuthError.EmailAlreadyRegistered);
        }

        var user = new AppUser
        {
            Id = Guid.NewGuid(),
            Name = request.Name.Trim(),
            Email = normalizedEmail,
            CreatedAtUtc = DateTime.UtcNow
        };

        // PasswordHasher<AppUser> es el mismo hasher que usa ASP.NET Core Identity
        // (PBKDF2 con salt aleatorio por usuario), sin necesitar IdentityDbContext,
        // UserManager ni convertir el proyecto a Identity completo.
        user.PasswordHash = _passwordHasher.HashPassword(user, request.Password);

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        return AuthResult.Success(BuildAuthResponse(user));
    }

    public async Task<AuthResult> LoginAsync(LoginRequest request)
    {
        var normalizedEmail = NormalizeEmail(request.Email);

        var user = await _db.Users.SingleOrDefaultAsync(u => u.Email == normalizedEmail);
        if (user is null)
        {
            // Mismo error que "password incorrecta": no revelar si el email existe.
            return AuthResult.Failure(AuthError.InvalidCredentials);
        }

        var verification = _passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password);
        if (verification == PasswordVerificationResult.Failed)
        {
            return AuthResult.Failure(AuthError.InvalidCredentials);
        }

        return AuthResult.Success(BuildAuthResponse(user));
    }

    public Task<AppUser?> GetByIdAsync(Guid userId) =>
        _db.Users.SingleOrDefaultAsync(u => u.Id == userId);

    private AuthResponse BuildAuthResponse(AppUser user)
    {
        var (token, expiresAt) = _jwtTokenGenerator.GenerateToken(user);

        return new AuthResponse
        {
            Token = token,
            ExpiresAt = expiresAt,
            User = new UserResponse
            {
                Id = user.Id,
                Name = user.Name,
                Email = user.Email
            }
        };
    }

    /// <summary>
    /// Misma normalizacion en Register y Login, consistente con el indice UNIQUE
    /// de PostgreSQL sobre Users.Email (que compara el valor tal como se almacena).
    /// </summary>
    private static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();
}
