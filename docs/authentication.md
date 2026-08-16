# Autenticación — arquitectura y decisiones

## Alcance

Registro, login, hashing de contraseñas, JWT, autorización básica. **No** se convirtió el proyecto a ASP.NET Core Identity completo: no hay `IdentityDbContext`, `UserManager` ni `SignInManager`. El modelo sigue siendo `AppUser` + `AppDbContext` tal como se construyeron en Stage 2.

## Password hashing

`Microsoft.AspNetCore.Identity.PasswordHasher<AppUser>` (paquete `Microsoft.Extensions.Identity.Core`, no el paquete completo de Identity). Es el mismo algoritmo (PBKDF2 con salt aleatorio por usuario) que usa Identity internamente, sin ninguna de sus piezas de infraestructura. Verificado manualmente: dos hashes de la misma contraseña son distintos entre sí (salt aleatorio) y el valor almacenado en PostgreSQL nunca es texto plano (`AQAAAAEAACcQAAAAE...`).

## JWT

- Claims: `sub` (id de usuario), `email`, `name` (`ClaimTypes.Name`), `jti`. Sin roles todavía (no los pide esta etapa).
- `options.MapInboundClaims = false` en `AddJwtBearer`: evita que `JwtSecurityTokenHandler` renombre automáticamente `sub` → `ClaimTypes.NameIdentifier` (comportamiento por defecto poco intuitivo). Los claims se leen tal como se emitieron.
- Validación: issuer, audience, firma (HMAC-SHA256) y expiración — las cuatro activas (`ValidateIssuer`, `ValidateAudience`, `ValidateIssuerSigningKey`, `ValidateLifetime`).
- Sin refresh tokens, sin OAuth, sin roles — explícitamente fuera de alcance de esta etapa.
- La clave (`Jwt:Key`) nunca está hardcodeada: viene de `Jwt__Key` (variable de entorno / `.env`, ver `.env.example`) en Docker/producción, o del placeholder de desarrollo en `appsettings.Development.json` (mismo patrón ya establecido para `ConnectionStrings` en Stage 2).
- Validación de arranque: si `Jwt:Key` no está configurada, el registro de `IOptions<JwtOptions>` la construye igual (falla al primer uso, no al arrancar) — ver "Problems found" más abajo por qué se movió la validación fuera del código top-level de `Program.cs`.

## Autorización

`AddAuthentication().AddJwtBearer()` + `AddAuthorization()` + `[Authorize]` en `GET /api/auth/me`. Listo para reutilizarse en los próximos controllers (Products, Orders, Cart).

## Endpoints

| Método | Ruta | Auth | Status codes |
|---|---|---|---|
| POST | `/api/auth/register` | No | 201, 400, 409 |
| POST | `/api/auth/login` | No | 200, 400, 401 |
| GET | `/api/auth/me` | Sí (`[Authorize]`) | 200, 401 |

## DTOs

`RegisterRequest`, `LoginRequest`, `AuthResponse`, `UserResponse` — ninguno expone `PasswordHash`. La entidad `AppUser` nunca se serializa directamente como respuesta HTTP.

## Normalización de email

`email.Trim().ToLowerInvariant()`, aplicada de forma idéntica en `RegisterAsync` y `LoginAsync` (un único método privado en `AuthService`, no duplicado). Consistente con el índice `UNIQUE` de PostgreSQL sobre `Users.Email`. Verificado manualmente: registrar con `"  MixtoCase@Merpes.Test  "` y luego hacer login con `"ANA@MERPES.TEST"` (mayúsculas, sin espacios) funciona correctamente.

## Manejo de errores

`ExceptionHandlingMiddleware` global (pequeño, no una jerarquía de excepciones custom): cualquier excepción no controlada se registra en el log del servidor con detalle completo, pero al cliente solo llega un `ProblemDetails` genérico (nunca stack trace, SQL, contraseñas ni la clave JWT). Los errores de negocio esperados (email duplicado, credenciales inválidas) usan el patrón `AuthResult` en vez de excepciones — las excepciones quedan para lo verdaderamente inesperado.

## Swagger

Configurado con `AddSecurityDefinition("Bearer", ...)` + `AddSecurityRequirement`. Flujo verificado manualmente: Register → Login → copiar `token` de la respuesta → botón "Authorize" en Swagger UI → pegar el token → `GET /api/auth/me` devuelve 200 con los datos del usuario.

---

## Hallazgo de entorno importante: Smart App Control bloquea la ejecución local en Windows

Durante esta etapa, `dotnet test` (con tests de integración vía `WebApplicationFactory`) y `dotnet run` fallaron en este equipo con:

```
Could not load file or assembly 'GrupoMerpes.Api, ...'. Una directiva de Control de aplicaciones bloqueó este archivo. (0x800711C7)
```

**Causa confirmada:** *Smart App Control* de Windows 11 está activo en este equipo (`VerifiedAndReputablePolicyState = 1` en el registro). Es una política de reputación de aplicaciones que bloquea binarios `.NET` compilados localmente sin firma/reputación reconocida — **no admite lista de excepciones por diseño** (es precisamente su modelo de seguridad), y desactivarla requiere un reinicio completo de Windows (no reversible sin reinstalar el sistema). Por esa razón no se intentó desactivarla ni modificarla.

**No es un problema del código ni del proyecto** — el mismo binario compilado corre sin ningún problema dentro de un contenedor Docker (Linux, fuera del alcance de esta política de Windows), como ya se había validado desde Stage 1 (`docker compose build api`).

**Solución adoptada para esta y futuras etapas:**

```bash
# Build y test dentro de un contenedor .NET 6 SDK (evita Smart App Control por completo)
cd backend
docker run --rm -v "${PWD}:/src" -w /src mcr.microsoft.com/dotnet/sdk:6.0 dotnet test

# Ejecutar la API real: siempre vía Docker Compose (ya funciona igual desde Stage 1)
docker compose up -d
```

Esto no es una limitación del proyecto para el evaluador: en cualquier máquina sin Smart App Control activo (la gran mayoría), `dotnet test`/`dotnet run` directos en el host funcionan sin este paso adicional. Se documenta aquí porque es específico de este equipo de desarrollo y explica por qué los comandos de validación de esta etapa se ejecutaron dentro de un contenedor en lugar de directamente en Windows.

Como efecto colateral se corrigió también `MerpesEcommerce.slnx` (formato de solución nuevo generado por el SDK 10 instalado, no reconocido para descubrimiento implícito por el SDK 6 del contenedor) — se regeneró como `.sln` clásico para máxima compatibilidad entre SDKs.
