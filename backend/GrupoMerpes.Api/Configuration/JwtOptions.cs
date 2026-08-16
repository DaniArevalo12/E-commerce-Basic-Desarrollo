namespace GrupoMerpes.Api.Configuration;

/// <summary>
/// Enlazada desde la seccion "Jwt" de appsettings/variables de entorno
/// (ConnectionStrings__* usa el mismo mecanismo de doble guion bajo para Jwt__Key,
/// Jwt__Issuer, etc. - ver .env.example). La clave nunca esta hardcodeada en codigo.
/// </summary>
public class JwtOptions
{
    public const string SectionName = "Jwt";

    public string Key { get; set; } = string.Empty;
    public string Issuer { get; set; } = string.Empty;
    public string Audience { get; set; } = string.Empty;
    public int ExpiresMinutes { get; set; } = 120;
}
