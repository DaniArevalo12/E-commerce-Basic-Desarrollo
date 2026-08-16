using GrupoMerpes.Api.Dtos.Auth;

namespace GrupoMerpes.Api.Services;

public enum AuthError
{
    None,
    EmailAlreadyRegistered,
    InvalidCredentials
}

/// <summary>
/// Resultado explicito en vez de excepciones para flujos de negocio esperados
/// (email duplicado, credenciales invalidas). Las excepciones quedan reservadas
/// para errores realmente inesperados, que atrapa el middleware global.
/// </summary>
public class AuthResult
{
    public bool Succeeded { get; private init; }
    public AuthError Error { get; private init; } = AuthError.None;
    public AuthResponse? Response { get; private init; }

    public static AuthResult Success(AuthResponse response) => new()
    {
        Succeeded = true,
        Response = response
    };

    public static AuthResult Failure(AuthError error) => new()
    {
        Succeeded = false,
        Error = error
    };
}
