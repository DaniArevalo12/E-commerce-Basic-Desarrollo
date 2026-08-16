using Microsoft.AspNetCore.Authorization;
using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace GrupoMerpes.Api.Configuration;

/// <summary>
/// Sin este filtro, Swagger mostraba el candado Bearer en TODOS los endpoints
/// (incluidos los publicos como GET /api/products y POST /api/auth/register/login),
/// porque el requisito de seguridad se habia declarado a nivel de documento completo.
/// Este filtro anota con el requisito de seguridad unicamente las acciones que
/// realmente tienen [Authorize], para que Swagger refleje con precision cuales
/// endpoints son publicos y cuales exigen JWT.
/// </summary>
public class AuthorizeCheckOperationFilter : IOperationFilter
{
    public void Apply(OpenApiOperation operation, OperationFilterContext context)
    {
        var requiresAuth = context.MethodInfo.DeclaringType?.GetCustomAttributes(true).OfType<AuthorizeAttribute>().Any() == true
            || context.MethodInfo.GetCustomAttributes(true).OfType<AuthorizeAttribute>().Any();

        if (!requiresAuth)
        {
            return;
        }

        operation.Responses.TryAdd("401", new OpenApiResponse { Description = "No autenticado" });

        operation.Security = new List<OpenApiSecurityRequirement>
        {
            new()
            {
                {
                    new OpenApiSecurityScheme
                    {
                        Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
                    },
                    Array.Empty<string>()
                }
            }
        };
    }
}
