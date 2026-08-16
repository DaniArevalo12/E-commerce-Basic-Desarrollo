import { TestBed } from '@angular/core/testing';
import { Router, UrlTree } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { BehaviorSubject, Observable } from 'rxjs';

import { authGuard } from './auth.guard';
import { AuthService, AuthStatus } from '../services/auth.service';

describe('authGuard', () => {
  let authStatusSubject: BehaviorSubject<AuthStatus>;

  beforeEach(() => {
    authStatusSubject = new BehaviorSubject<AuthStatus>('unknown');

    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      providers: [{ provide: AuthService, useValue: { authStatus$: authStatusSubject.asObservable() } }],
    });
  });

  function runGuard(): Observable<boolean | UrlTree> {
    return TestBed.runInInjectionContext(() => authGuard({} as never, {} as never)) as Observable<boolean | UrlTree>;
  }

  it('permite el acceso cuando el usuario esta autenticado', (done) => {
    authStatusSubject.next('authenticated');

    runGuard().subscribe((result) => {
      expect(result).toBeTrue();
      done();
    });
  });

  it('redirige a /auth/login (UrlTree) cuando el usuario NO esta autenticado', (done) => {
    authStatusSubject.next('unauthenticated');

    runGuard().subscribe((result) => {
      expect(result instanceof UrlTree).toBeTrue();
      const router = TestBed.inject(Router);
      expect(router.serializeUrl(result as UrlTree)).toBe('/auth/login');
      done();
    });
  });

  it('espera a que authStatus$ salga de "unknown" antes de decidir (sin redireccion prematura)', (done) => {
    let emittedResult: boolean | UrlTree | undefined;

    runGuard().subscribe((result) => {
      emittedResult = result;
    });

    // Mientras sigue en 'unknown' (arranque de la app), el guard todavia no debe
    // haber resuelto nada.
    expect(emittedResult).toBeUndefined();

    authStatusSubject.next('authenticated');

    setTimeout(() => {
      expect(emittedResult).toBeTrue();
      done();
    });
  });
});
