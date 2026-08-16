import { HttpErrorResponse } from '@angular/common/http';

/**
 * Traduce errores HTTP a mensajes en español, seguros de mostrar al usuario.
 * Se centraliza aqui (en vez de repetir "if status === 401" en cada componente)
 * exactamente porque login y register comparten los mismos casos (401/409/red)
 * con distinto texto para cada uno via el parametro `overrides`.
 *
 * A proposito NUNCA se muestra `error.error?.detail` ni `.title` crudos del
 * backend: aunque hoy son mensajes seguros (ver ProblemDetails en el backend),
 * mostrar texto de servidor sin control aqui abriria la puerta a filtrar detalles
 * internos si el backend cambia en el futuro.
 */
export function mapApiError(
  error: HttpErrorResponse,
  overrides: Partial<Record<number, string>> = {},
): string {
  if (overrides[error.status]) {
    return overrides[error.status]!;
  }

  // status 0: el request nunca llego al servidor (sin red, CORS bloqueado, API caida).
  if (error.status === 0) {
    return 'No pudimos conectarnos. Intenta nuevamente.';
  }

  switch (error.status) {
    case 400:
      return 'Revisa los datos ingresados.';
    case 401:
      return 'Sesión inválida. Inicia sesión nuevamente.';
    case 404:
      return 'No encontramos lo que buscabas.';
    case 409:
      return 'Este recurso ya existe.';
    default:
      return 'Ocurrió un error inesperado. Intenta nuevamente.';
  }
}
