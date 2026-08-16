import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';

import { AuthService } from './auth.service';
import { TokenStorageService } from './token-storage.service';
import { CartService } from './cart.service';
import { environment } from '../../../environments/environment';
import { AuthResponse, UserResponse } from '../models/auth.model';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  let tokenStorageSpy: jasmine.SpyObj<TokenStorageService>;
  let cartServiceSpy: jasmine.SpyObj<CartService>;

  const user: UserResponse = { id: '1', name: 'Ana Compradora', email: 'ana@merpes.test' };
  const authResponse: AuthResponse = { token: 'header.payload.signature', expiresAt: '2099-01-01T00:00:00Z', user };

  beforeEach(() => {
    tokenStorageSpy = jasmine.createSpyObj<TokenStorageService>('TokenStorageService', [
      'saveToken',
      'getToken',
      'removeToken',
      'hasToken',
    ]);
    tokenStorageSpy.getToken.and.resolveTo(null);
    tokenStorageSpy.removeToken.and.resolveTo();
    tokenStorageSpy.saveToken.and.resolveTo();

    cartServiceSpy = jasmine.createSpyObj<CartService>('CartService', ['clear']);

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        { provide: TokenStorageService, useValue: tokenStorageSpy },
        { provide: CartService, useValue: cartServiceSpy },
      ],
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('login exitoso guarda el token y deja isAuthenticated$ en true', (done) => {
    service.login({ email: user.email, password: 'PasswordSegura123' }).subscribe(() => {
      expect(tokenStorageSpy.saveToken).toHaveBeenCalledWith(authResponse.token);

      service.isAuthenticated$.subscribe((isAuth) => {
        expect(isAuth).toBeTrue();
        done();
      });
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    req.flush(authResponse);
  });

  it('register exitoso NO guarda ningun token (sin login automatico)', () => {
    service.register({ name: user.name, email: user.email, password: 'PasswordSegura123' }).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/register`);
    expect(req.request.method).toBe('POST');
    req.flush(authResponse);

    expect(tokenStorageSpy.saveToken).not.toHaveBeenCalled();
  });

  it('logout elimina el token, limpia el usuario actual y VACIA el carrito', async () => {
    await service.logout();

    expect(tokenStorageSpy.removeToken).toHaveBeenCalled();
    service.currentUser$.subscribe((current) => expect(current).toBeNull());
    service.authStatus$.subscribe((status) => expect(status).toBe('unauthenticated'));
    // Problema heredado corregido en Stage 9: sin esto, el carrito de un usuario
    // sobreviviria al logout y quedaria visible para el siguiente usuario que
    // inicie sesion en el mismo dispositivo.
    expect(cartServiceSpy.clear).toHaveBeenCalled();
  });

  it('restoreSession: GET /me exitoso deja la sesion autenticada', async () => {
    tokenStorageSpy.getToken.and.resolveTo('a-valid-token');

    await service.restoreSession();

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/me`);
    expect(req.request.method).toBe('GET');
    req.flush(user);

    service.authStatus$.subscribe((status) => expect(status).toBe('authenticated'));
    service.currentUser$.subscribe((current) => expect(current).toEqual(user));
  });

  it('restoreSession: GET /me con 401 elimina el token y cierra la sesion', async () => {
    tokenStorageSpy.getToken.and.resolveTo('an-expired-token');

    await service.restoreSession();

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/me`);
    req.flush({ title: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(tokenStorageSpy.removeToken).toHaveBeenCalled();
    service.authStatus$.subscribe((status) => expect(status).toBe('unauthenticated'));
  });

  it('restoreSession: error de red en /me NO elimina el token (queda "unverified")', async () => {
    tokenStorageSpy.getToken.and.resolveTo('a-token-we-could-not-verify');

    await service.restoreSession();

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/me`);
    req.error(new ProgressEvent('network error'));

    expect(tokenStorageSpy.removeToken).not.toHaveBeenCalled();
    service.authStatus$.subscribe((status) => expect(status).toBe('unverified'));
  });
});
