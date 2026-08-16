import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { filter, map, take } from 'rxjs/operators';

import { AuthService } from '../services/auth.service';

/**
 * Guard funcional (CanActivateFn) - no tiene relacion con standalone components,
 * es solo la forma moderna de escribir un guard y funciona igual con rutas
 * definidas en NgModules via RouterModule.forChild.
 *
 * Espera a que authStatus$ salga de 'unknown' antes de decidir (filter + take(1)):
 * evita una redireccion prematura a /auth/login mientras restoreSession() todavia
 * esta resolviendo en el arranque de la app.
 */
export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.authStatus$.pipe(
    filter((status) => status !== 'unknown'),
    take(1),
    map((status) => (status === 'unauthenticated' ? router.createUrlTree(['/auth/login']) : true)),
  );
};
