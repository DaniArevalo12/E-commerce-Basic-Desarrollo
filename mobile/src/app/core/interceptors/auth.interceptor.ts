import { Injectable } from '@angular/core';
import {
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { from, Observable } from 'rxjs';
import { switchMap } from 'rxjs/operators';

import { TokenStorageService } from '../services/token-storage.service';

// Rutas que nunca deben llevar el header Authorization: todavia no existe sesion
// en el momento en que se llaman.
const PUBLIC_PATHS = ['/auth/login', '/auth/register'];

/**
 * No implementa refresh ni reintenta sobre 401 -a proposito: no hay refresh
 * tokens en esta prueba (ver Stage 3), y reintentar automaticamente sobre un 401
 * es exactamente como se producen los loops de reintento infinito que pide
 * evitar el enunciado. Un 401 simplemente sigue su curso hacia el `subscribe`
 * que hizo la llamada (AuthService.restoreSession ya sabe interpretarlo).
 */
@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(private readonly tokenStorage: TokenStorageService) {}

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    if (PUBLIC_PATHS.some((path) => req.url.includes(path))) {
      return next.handle(req);
    }

    return from(this.tokenStorage.getToken()).pipe(
      switchMap((token) => {
        if (!token) {
          return next.handle(req);
        }

        // Nunca se loggea el token (ni aqui ni en ningun otro lugar del
        // interceptor): un console.log del request headers expondria el JWT.
        const authorizedReq = req.clone({
          setHeaders: { Authorization: `Bearer ${token}` },
        });
        return next.handle(authorizedReq);
      }),
    );
  }
}
