/**
 * Forma de las respuestas de error del backend (ProblemDetails de ASP.NET Core,
 * ver Middleware/ExceptionHandlingMiddleware.cs y los Problem(...) de los
 * controllers). No es un modelo especulativo: es el contrato real que la API ya
 * devuelve desde Stage 3.
 */
export interface ApiError {
  status: number;
  title: string;
  detail?: string;
}
