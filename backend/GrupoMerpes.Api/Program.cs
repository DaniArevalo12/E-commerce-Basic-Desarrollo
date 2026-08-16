using System.Text;
using GrupoMerpes.Api.Configuration;
using GrupoMerpes.Api.Data;
using GrupoMerpes.Api.Entities;
using GrupoMerpes.Api.Middleware;
using GrupoMerpes.Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services.AddControllers();
// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    // Permite al evaluador introducir el JWT en Swagger UI (boton "Authorize") y
    // ejecutar endpoints protegidos sin salir de la documentacion.
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "Bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Pegar unicamente el token JWT (sin el prefijo 'Bearer ', Swagger lo agrega solo)."
    });
    // A proposito NO se usa AddSecurityRequirement aqui (eso marcaria TODOS los
    // endpoints como protegidos, incluyendo el catalogo publico). El filtro decide
    // por operacion, mirando si el endpoint tiene [Authorize] de verdad.
    options.OperationFilter<AuthorizeCheckOperationFilter>();
});

// La connection string nunca esta hardcodeada: viene de appsettings (dev local) o de
// las variables de entorno ConnectionStrings__DefaultConnection que inyecta Docker
// Compose (ver .env.example). Las migraciones se aplican de forma explicita con
// `dotnet ef database update` (ver docs/database.md) - no se llama Database.Migrate()
// aqui a proposito, para que el esquema de la base de datos sea siempre reproducible
// mediante un paso deliberado, no un efecto secundario silencioso del arranque.
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

// --- Autenticacion basica (sin ASP.NET Identity completo) ---
// PasswordHasher<AppUser> es el mismo algoritmo (PBKDF2 + salt) que usa Identity,
// pero sin IdentityDbContext, UserManager ni SignInManager: nuestro modelo sigue
// siendo AppUser + AppDbContext tal como se construyeron en Stage 2.
builder.Services.AddScoped<IPasswordHasher<AppUser>, PasswordHasher<AppUser>>();
builder.Services.AddScoped<IJwtTokenGenerator, JwtTokenGenerator>();
builder.Services.AddScoped<IAuthService, AuthService>();

// --- Catalogo de productos ---
builder.Services.AddScoped<IProductService, ProductService>();

// --- Pedidos ---
builder.Services.AddScoped<IOrderService, OrderService>();

builder.Services.Configure<JwtOptions>(builder.Configuration.GetSection(JwtOptions.SectionName));

var jwtOptions = builder.Configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>()
    ?? throw new InvalidOperationException("La seccion de configuracion 'Jwt' no esta presente.");

if (string.IsNullOrWhiteSpace(jwtOptions.Key))
{
    // Falla rapido y explicito al arrancar en vez de emitir tokens con una clave
    // vacia/insegura. La clave real llega por Jwt__Key (env var / .env), nunca
    // hardcodeada en este archivo.
    throw new InvalidOperationException(
        "Jwt:Key no esta configurada. Define la variable de entorno Jwt__Key (ver .env.example).");
}

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        // Evita el remapeo automatico de "sub" -> ClaimTypes.NameIdentifier que hace
        // JwtSecurityTokenHandler por defecto: los claims se leen tal como se
        // emitieron (JwtRegisteredClaimNames.Sub), sin sorpresas.
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtOptions.Issuer,
            ValidateAudience = true,
            ValidAudience = jwtOptions.Audience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtOptions.Key)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromSeconds(30)
        };
    });

builder.Services.AddAuthorization();

// --- CORS ---
// Orígenes explícitos leídos de configuración (Cors:AllowedOrigins), nunca
// AllowAnyOrigin(). En desarrollo (appsettings.Development.json) se permiten los
// puertos por defecto de "ionic serve" (8100) y "ng serve" (4200) -el frontend
// (Stage 6) todavía no hace ninguna petición HTTP real, pero la política queda
// lista para cuando la use (Stage 7 en adelante). Producción debe definir sus
// propios orígenes vía Cors__AllowedOrigins (env var), nunca heredar los de dev.
const string FrontendCorsPolicy = "Frontend";
var corsAllowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? Array.Empty<string>();

builder.Services.AddCors(options =>
{
    options.AddPolicy(FrontendCorsPolicy, policy =>
    {
        if (corsAllowedOrigins.Length > 0)
        {
            policy.WithOrigins(corsAllowedOrigins).AllowAnyHeader().AllowAnyMethod();
        }
        // Sin orígenes configurados (ej. si Cors__AllowedOrigins no se definió en
        // producción), la política no permite ningún origen -falla de forma segura
        // en vez de abrir CORS por accidente.
    });
});

var app = builder.Build();

app.UseMiddleware<ExceptionHandlingMiddleware>();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

app.UseCors(FrontendCorsPolicy);

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();

// Necesario para que WebApplicationFactory<Program> (tests de integracion) pueda
// referenciar este entry point de top-level statements.
public partial class Program { }
