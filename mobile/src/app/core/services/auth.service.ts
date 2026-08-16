import { Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { map, tap } from 'rxjs/operators';

import { ApiService } from './api.service';
import { TokenStorageService } from './token-storage.service';
import { CartService } from './cart.service';
import { AuthResponse, LoginRequest, RegisterRequest, UserResponse } from '../models/auth.model';

/**
 * 'unknown'        - todavia no se comprobo si hay sesion (arranque de la app).
 * 'authenticated'   - token presente y GET /me confirmo que es valido.
 * 'unauthenticated' - no hay token, o /me respondio 401 (token invalido/expirado).
 * 'unverified'      - hay token pero /me fallo por red/servidor (no por 401): no
 *                      se asume que la sesion es invalida solo porque no se pudo
 *                      comprobar (ver restoreSession()).
 */
export type AuthStatus = 'unknown' | 'authenticated' | 'unauthenticated' | 'unverified';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly currentUserSubject = new BehaviorSubject<UserResponse | null>(null);
  private readonly authStatusSubject = new BehaviorSubject<AuthStatus>('unknown');

  readonly currentUser$ = this.currentUserSubject.asObservable();
  readonly authStatus$ = this.authStatusSubject.asObservable();

  readonly isAuthenticated$ = this.authStatus$.pipe(
    map((status) => status === 'authenticated' || status === 'unverified'),
  );

  constructor(
    private readonly api: ApiService,
    private readonly tokenStorage: TokenStorageService,
    private readonly cartService: CartService,
  ) {}

  register(request: RegisterRequest): Observable<AuthResponse> {
    // A proposito NO guarda el token ni actualiza el estado de sesion: el flujo
    // pedido es registro -> mensaje de exito -> /auth/login, sin login automatico.
    return this.api.post<AuthResponse>('/auth/register', request);
  }

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.api.post<AuthResponse>('/auth/login', request).pipe(
      tap((response) => {
        void this.tokenStorage.saveToken(response.token);
        this.currentUserSubject.next(response.user);
        this.authStatusSubject.next('authenticated');
      }),
    );
  }

  async logout(): Promise<void> {
    await this.tokenStorage.removeToken();
    this.currentUserSubject.next(null);
    this.authStatusSubject.next('unauthenticated');

    // Problema heredado corregido en Stage 9: sin esto, el carrito (estado en
    // memoria compartido a nivel de app, ver CartService) sobrevivia al logout.
    // En el mismo dispositivo, un Usuario B que iniciara sesion despues veria el
    // carrito que dejo el Usuario A -un carrito es personal, no debe persistir
    // entre sesiones de distintos usuarios.
    this.cartService.clear();
  }

  me(): Observable<UserResponse> {
    return this.api.get<UserResponse>('/auth/me');
  }

  isAuthenticated(): boolean {
    const status = this.authStatusSubject.value;
    return status === 'authenticated' || status === 'unverified';
  }

  /**
   * Se ejecuta una sola vez al arrancar la app (ver AppComponent). No redirige
   * -solo actualiza authStatus$; AuthGuard es quien decide que hacer con eso.
   */
  async restoreSession(): Promise<void> {
    const token = await this.tokenStorage.getToken();

    if (!token) {
      this.authStatusSubject.next('unauthenticated');
      return;
    }

    this.me().subscribe({
      next: (user) => {
        this.currentUserSubject.next(user);
        this.authStatusSubject.next('authenticated');
      },
      error: (error: HttpErrorResponse) => {
        if (error.status === 401) {
          // Token invalido/expirado de verdad: ahi si se cierra la sesion.
          void this.tokenStorage.removeToken();
          this.authStatusSubject.next('unauthenticated');
        } else {
          // Error de red/servidor: NO se borra el token ni se asume sesion
          // invalida solo porque no se pudo comprobar en este instante.
          this.authStatusSubject.next('unverified');
        }
      },
    });
  }
}
