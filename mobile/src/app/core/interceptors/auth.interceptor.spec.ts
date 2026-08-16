import { HttpHandler, HttpRequest, HttpResponse } from '@angular/common/http';
import { of } from 'rxjs';

import { AuthInterceptor } from './auth.interceptor';
import { TokenStorageService } from '../services/token-storage.service';
import { environment } from '../../../environments/environment';

describe('AuthInterceptor', () => {
  let interceptor: AuthInterceptor;
  let tokenStorageSpy: jasmine.SpyObj<TokenStorageService>;

  beforeEach(() => {
    tokenStorageSpy = jasmine.createSpyObj<TokenStorageService>('TokenStorageService', ['getToken']);
    interceptor = new AuthInterceptor(tokenStorageSpy);
  });

  function fakeHandler(assertion: (req: HttpRequest<unknown>) => void): HttpHandler {
    return {
      handle: (req: HttpRequest<unknown>) => {
        assertion(req);
        return of(new HttpResponse({ status: 200 }));
      },
    };
  }

  it('agrega Authorization: Bearer <token> cuando existe token', (done) => {
    tokenStorageSpy.getToken.and.resolveTo('my-token');
    const req = new HttpRequest('GET', `${environment.apiUrl}/products`);

    interceptor
      .intercept(
        req,
        fakeHandler((sentReq) => {
          expect(sentReq.headers.get('Authorization')).toBe('Bearer my-token');
        }),
      )
      .subscribe(() => done());
  });

  it('NO agrega el header Authorization cuando no hay token', (done) => {
    tokenStorageSpy.getToken.and.resolveTo(null);
    const req = new HttpRequest('GET', `${environment.apiUrl}/products`);

    interceptor
      .intercept(
        req,
        fakeHandler((sentReq) => {
          expect(sentReq.headers.has('Authorization')).toBeFalse();
        }),
      )
      .subscribe(() => done());
  });

  it('NO agrega el header Authorization a /auth/login aunque exista token', (done) => {
    tokenStorageSpy.getToken.and.resolveTo('my-token');
    const req = new HttpRequest('POST', `${environment.apiUrl}/auth/login`, {});

    interceptor
      .intercept(
        req,
        fakeHandler((sentReq) => {
          expect(sentReq.headers.has('Authorization')).toBeFalse();
        }),
      )
      .subscribe(() => done());

    // Con la exclusion por ruta, getToken() nunca deberia llamarse para este request.
    expect(tokenStorageSpy.getToken).not.toHaveBeenCalled();
  });

  it('NO agrega el header Authorization a /auth/register aunque exista token', (done) => {
    tokenStorageSpy.getToken.and.resolveTo('my-token');
    const req = new HttpRequest('POST', `${environment.apiUrl}/auth/register`, {});

    interceptor
      .intercept(
        req,
        fakeHandler((sentReq) => {
          expect(sentReq.headers.has('Authorization')).toBeFalse();
        }),
      )
      .subscribe(() => done());
  });
});
