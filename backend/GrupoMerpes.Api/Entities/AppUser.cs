namespace GrupoMerpes.Api.Entities;

/// <summary>
/// Usuario de la aplicacion. Se llama "AppUser" (no "User") para evitar el conflicto
/// de nombres con Microsoft.AspNetCore.Identity y con el tipo SQL reservado "User".
/// </summary>
public class AppUser
{
    public Guid Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    /// <summary>
    /// Hash de la contrasena (nunca texto plano). Se genera en el Stage de autenticacion
    /// con Microsoft.AspNetCore.Identity.PasswordHasher&lt;AppUser&gt;.
    /// </summary>
    public string PasswordHash { get; set; } = string.Empty;

    public DateTime CreatedAtUtc { get; set; }

    public ICollection<Order> Orders { get; set; } = new List<Order>();
}
