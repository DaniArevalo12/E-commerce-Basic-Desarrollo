using GrupoMerpes.Api.Entities;
using Microsoft.AspNetCore.Identity;
using Xunit;

namespace GrupoMerpes.Api.Tests.Unit;

public class PasswordHashingTests
{
    private readonly IPasswordHasher<AppUser> _hasher = new PasswordHasher<AppUser>();

    private static AppUser BuildUser() => new()
    {
        Id = Guid.NewGuid(),
        Name = "Usuario Test",
        Email = "test@merpes.test"
    };

    [Fact]
    public void Password_nunca_se_almacena_en_texto_plano()
    {
        var user = BuildUser();
        var hash = _hasher.HashPassword(user, "MiPasswordSegura123");

        Assert.NotEqual("MiPasswordSegura123", hash);
        Assert.DoesNotContain("MiPasswordSegura123", hash);
    }

    [Fact]
    public void Password_correcta_verifica_como_exitosa()
    {
        var user = BuildUser();
        var hash = _hasher.HashPassword(user, "MiPasswordSegura123");

        var result = _hasher.VerifyHashedPassword(user, hash, "MiPasswordSegura123");

        Assert.Equal(PasswordVerificationResult.Success, result);
    }

    [Fact]
    public void Password_incorrecta_falla_la_verificacion()
    {
        var user = BuildUser();
        var hash = _hasher.HashPassword(user, "MiPasswordSegura123");

        var result = _hasher.VerifyHashedPassword(user, hash, "OtraPasswordDistinta");

        Assert.Equal(PasswordVerificationResult.Failed, result);
    }

    [Fact]
    public void Dos_hashes_de_la_misma_password_son_distintos_por_el_salt_aleatorio()
    {
        var user = BuildUser();

        var hash1 = _hasher.HashPassword(user, "MiPasswordSegura123");
        var hash2 = _hasher.HashPassword(user, "MiPasswordSegura123");

        Assert.NotEqual(hash1, hash2);
    }
}
