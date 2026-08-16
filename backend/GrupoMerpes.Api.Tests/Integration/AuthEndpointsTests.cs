using System.Net;
using System.Net.Http.Json;
using GrupoMerpes.Api.Dtos.Auth;
using Xunit;

namespace GrupoMerpes.Api.Tests.Integration;

public class AuthEndpointsTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly HttpClient _client;

    public AuthEndpointsTests(CustomWebApplicationFactory factory)
    {
        _client = factory.CreateClient();
    }

    private static RegisterRequest ValidRegisterRequest(string email) => new()
    {
        Name = "Compradora Demo",
        Email = email,
        Password = "PasswordSegura123"
    };

    [Fact]
    public async Task Register_con_datos_validos_devuelve_201_y_no_expone_el_hash()
    {
        var response = await _client.PostAsJsonAsync("/api/auth/register", ValidRegisterRequest("nueva@merpes.test"));

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var body = await response.Content.ReadAsStringAsync();
        Assert.DoesNotContain("passwordHash", body, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("PasswordSegura123", body);
    }

    [Fact]
    public async Task Register_con_email_duplicado_devuelve_409()
    {
        var request = ValidRegisterRequest("duplicado@merpes.test");

        await _client.PostAsJsonAsync("/api/auth/register", request);
        var second = await _client.PostAsJsonAsync("/api/auth/register", request);

        Assert.Equal(HttpStatusCode.Conflict, second.StatusCode);
    }

    [Fact]
    public async Task Register_normaliza_el_email_y_Login_funciona_con_otra_capitalizacion()
    {
        await _client.PostAsJsonAsync("/api/auth/register", ValidRegisterRequest("  MixtoCase@Merpes.Test  "));

        var login = await _client.PostAsJsonAsync("/api/auth/login", new LoginRequest
        {
            Email = "mixtocase@merpes.test",
            Password = "PasswordSegura123"
        });

        Assert.Equal(HttpStatusCode.OK, login.StatusCode);
    }

    [Fact]
    public async Task Login_con_credenciales_correctas_devuelve_200_y_un_JWT()
    {
        var email = "login-ok@merpes.test";
        await _client.PostAsJsonAsync("/api/auth/register", ValidRegisterRequest(email));

        var response = await _client.PostAsJsonAsync("/api/auth/login", new LoginRequest
        {
            Email = email,
            Password = "PasswordSegura123"
        });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var auth = await response.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.NotNull(auth);
        Assert.False(string.IsNullOrWhiteSpace(auth!.Token));
        Assert.Equal(email, auth.User.Email);
    }

    [Fact]
    public async Task Login_con_password_incorrecta_devuelve_401()
    {
        var email = "login-fail@merpes.test";
        await _client.PostAsJsonAsync("/api/auth/register", ValidRegisterRequest(email));

        var response = await _client.PostAsJsonAsync("/api/auth/login", new LoginRequest
        {
            Email = email,
            Password = "PasswordIncorrecta"
        });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Me_sin_token_devuelve_401()
    {
        var response = await _client.GetAsync("/api/auth/me");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Me_con_token_invalido_devuelve_401()
    {
        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", "token-invalido-y-malformado");

        var response = await _client.GetAsync("/api/auth/me");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Me_con_token_valido_devuelve_200_y_los_datos_del_usuario()
    {
        var email = "me-ok@merpes.test";
        var register = await _client.PostAsJsonAsync("/api/auth/register", ValidRegisterRequest(email));
        var registered = await register.Content.ReadFromJsonAsync<AuthResponse>();

        _client.DefaultRequestHeaders.Authorization =
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", registered!.Token);

        var response = await _client.GetAsync("/api/auth/me");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var me = await response.Content.ReadFromJsonAsync<UserResponse>();
        Assert.Equal(email, me!.Email);
        Assert.Equal("Compradora Demo", me.Name);
    }
}
