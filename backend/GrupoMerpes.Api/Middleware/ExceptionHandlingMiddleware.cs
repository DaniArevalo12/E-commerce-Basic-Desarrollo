using Microsoft.AspNetCore.Mvc;

namespace GrupoMerpes.Api.Middleware;

/// <summary>
/// Middleware global pequeno y explicito (no una infraestructura de excepciones
/// custom): atrapa cualquier excepcion no manejada y devuelve un ProblemDetails
/// generico. Nunca expone stack trace, SQL, contraseñas ni la clave de JWT al
/// cliente -esos detalles solo van al log del servidor.
/// </summary>
public class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;

    public ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Excepcion no controlada procesando {Method} {Path}", context.Request.Method, context.Request.Path);

            context.Response.ContentType = "application/problem+json";
            context.Response.StatusCode = StatusCodes.Status500InternalServerError;

            var problem = new ProblemDetails
            {
                Status = StatusCodes.Status500InternalServerError,
                Title = "Ocurrio un error inesperado.",
                Detail = "Intenta nuevamente. Si el problema persiste, contacta al equipo tecnico."
            };

            await context.Response.WriteAsJsonAsync(problem);
        }
    }
}
