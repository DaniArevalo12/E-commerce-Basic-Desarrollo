using System.IdentityModel.Tokens.Jwt;
using GrupoMerpes.Api.Configuration;
using GrupoMerpes.Api.Entities;
using GrupoMerpes.Api.Services;
using Microsoft.Extensions.Options;
using Xunit;

namespace GrupoMerpes.Api.Tests.Unit;

public class JwtTokenGeneratorTests
{
    private static JwtTokenGenerator BuildGenerator(int expiresMinutes = 120) =>
        new(Options.Create(new JwtOptions
        {
            Key = "unit-test-signing-key-at-least-32-characters-long",
            Issuer = "GrupoMerpes.Api.Tests",
            Audience = "GrupoMerpes.Mobile.Tests",
            ExpiresMinutes = expiresMinutes
        }));

    private static AppUser BuildUser() => new()
    {
        Id = Guid.NewGuid(),
        Name = "Usuario Test",
        Email = "test@merpes.test"
    };

    [Fact]
    public void El_token_contiene_los_claims_minimos_esperados()
    {
        var generator = BuildGenerator();
        var user = BuildUser();

        var (token, _) = generator.GenerateToken(user);
        var jwt = new JwtSecurityTokenHandler().ReadJwtToken(token);

        Assert.Equal(user.Id.ToString(), jwt.Claims.Single(c => c.Type == JwtRegisteredClaimNames.Sub).Value);
        Assert.Equal(user.Email, jwt.Claims.Single(c => c.Type == JwtRegisteredClaimNames.Email).Value);
        Assert.Contains(jwt.Claims, c => c.Type == System.Security.Claims.ClaimTypes.Name && c.Value == user.Name);
    }

    [Fact]
    public void El_token_expira_segun_ExpiresMinutes_configurado()
    {
        var generator = BuildGenerator(expiresMinutes: 30);
        var user = BuildUser();

        var (token, expiresAt) = generator.GenerateToken(user);
        var jwt = new JwtSecurityTokenHandler().ReadJwtToken(token);

        Assert.True(jwt.ValidTo > DateTime.UtcNow);
        Assert.True(jwt.ValidTo <= DateTime.UtcNow.AddMinutes(31));
        Assert.Equal(expiresAt.ToString("u"), jwt.ValidTo.ToString("u"));
    }

    [Fact]
    public void El_issuer_y_audience_del_token_coinciden_con_la_configuracion()
    {
        var generator = BuildGenerator();
        var user = BuildUser();

        var (token, _) = generator.GenerateToken(user);
        var jwt = new JwtSecurityTokenHandler().ReadJwtToken(token);

        Assert.Equal("GrupoMerpes.Api.Tests", jwt.Issuer);
        Assert.Equal("GrupoMerpes.Mobile.Tests", jwt.Audiences.Single());
    }
}
