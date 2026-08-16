# Frontend authentication — Login, Register, JWT, sesión

Flujo completo de extremo a extremo: Ionic (`LoginPage`/`RegisterPage`) → `AuthService` → `HttpClient` → `AuthInterceptor` → ASP.NET Core JWT (Stage 3) → PostgreSQL (Stage 2).

## Login

`features/auth/pages/login/`. Formulario reactivo (`ReactiveFormsModule`) con `email` (`required`, `email`) y `password` (`required`). Estados `idle`/`loading`/`error` controlados en el componente — botón deshabilitado y con `ion-spinner` durante `loading`, evita doble submit con un guard temprano en `submit()`. Mostrar/ocultar contraseña con un botón `ion-button fill="clear"` dentro del `ion-item` (icono `eye-outline`/`eye-off-outline`, sin ningún plugin nuevo).

Errores: `401` → **"Correo o contraseña incorrectos."**; error de red (`status 0`) → **"No pudimos conectarnos. Intenta nuevamente."** (via `mapApiError`, ver más abajo). Nunca se muestra el `title`/`detail` crudo del backend.

## Register

`features/auth/pages/register/`. Campos `name`/`email`/`password` — revisados contra `RegisterRequest.cs` real del backend antes de escribir el formulario (`Name`, `Email`, `Password`; `[MinLength(8)]` en `Password`). El frontend valida el mismo mínimo de 8 caracteres (`MIN_PASSWORD_LENGTH` en `register.page.ts`, documentado como mejora de UX, no reemplazo de la validación real del servidor).

`409` → **"Este correo ya está registrado."** Tras un registro exitoso: `ToastController` con mensaje de éxito → `router.navigateByUrl('/auth/login')`. **Sin login automático** — `AuthService.register()` deliberadamente no guarda el token que el backend sí devuelve en la respuesta.

## JWT / Auth models

`core/models/auth.model.ts` — espejo exacto de `RegisterRequest`, `LoginRequest`, `AuthResponse`, `UserResponse` (`backend/GrupoMerpes.Api/Dtos/Auth/*.cs`). Ninguna propiedad inventada.

## Ionic Storage — `TokenStorageService`

`@ionic/storage-angular` 4.0.0. Único punto de acceso a `Storage`: `core/services/token-storage.service.ts` (`saveToken`/`getToken`/`removeToken`/`hasToken`). Ningún componente ni otro servicio toca `Storage` directamente.

**Limitaciones documentadas (también como comentario en el propio archivo):** en navegador, Ionic Storage usa IndexedDB — no es almacenamiento cifrado, cualquier script con acceso al origen puede leerlo, igual que `localStorage`. En una app Cordova empaquetada usa SQLite nativo, que tampoco equivale a un secure enclave (Keychain/Keystore). Es aceptable para el JWT de esta prueba (expira en un plazo corto — `Jwt:ExpiresMinutes`, Stage 3), pero no sería el mecanismo elegido para credenciales sensibles de producción real (ahí correspondería un plugin de almacenamiento seguro nativo, fuera de alcance).

Nunca se guarda la contraseña — ni en Ionic Storage ni en ningún otro lugar.

## AuthService

`core/services/auth.service.ts`. Estado reactivo con `BehaviorSubject`:

- `currentUser$: Observable<UserResponse | null>`
- `authStatus$: Observable<AuthStatus>`, con `AuthStatus = 'unknown' | 'authenticated' | 'unauthenticated' | 'unverified'`
- `isAuthenticated$` derivado (`true` para `'authenticated'` y `'unverified'`)

`register()`/`login()`/`logout()`/`me()`/`isAuthenticated()` como se pidió. `login()` guarda el token y actualiza el estado; `register()` no. `logout()` no llama a ningún endpoint del backend — **no existe `POST /api/auth/logout`** (Stage 3 nunca lo implementó), así que no se inventó uno; `logout()` solo limpia estado local.

### `restoreSession()` — arranque de la app

```
token ausente          -> authStatus$ = 'unauthenticated'
token presente + /me 200 -> authStatus$ = 'authenticated', currentUser$ = user
token presente + /me 401 -> se borra el token, authStatus$ = 'unauthenticated'
token presente + red/5xx -> el token NO se borra, authStatus$ = 'unverified'
```

El estado `'unverified'` es la pieza que responde directamente a "diferenciar sesión no comprobada de sesión inválida": un fallo de red no es lo mismo que un token realmente inválido, y no debe expulsar al usuario. Se llama una sola vez desde `AppComponent` (constructor) — no bloquea el render inicial ni redirige por sí mismo.

## AuthInterceptor

`core/interceptors/auth.interceptor.ts`. Agrega `Authorization: Bearer <token>` únicamente cuando `TokenStorageService.getToken()` resuelve un valor no nulo, y nunca a `/auth/login`/`/auth/register` (lista `PUBLIC_PATHS`, comprobada antes de siquiera leer el storage). Resuelve la asincronía de Ionic Storage con `from(...).pipe(switchMap(...))`. No implementa refresh ni reintento sobre `401` — deliberado: no hay refresh tokens en esta prueba, y reintentar automáticamente sobre un `401` es exactamente cómo se producen los loops que se pidió evitar.

## AuthGuard

`core/guards/auth.guard.ts`, guard funcional (`CanActivateFn` — no tiene relación con standalone components, es solo la forma moderna de escribirlo, funciona igual con `RouterModule.forChild`). Protege únicamente `/orders` (`app-routing.module.ts`, `canActivate: [authGuard]`); `/products` y `/auth` quedan explícitamente públicas.

Espera con `filter(status => status !== 'unknown') + take(1)` a que `restoreSession()` resuelva antes de decidir — evita una redirección prematura a `/auth/login` mientras la app todavía está arrancando. Usuario no autenticado → `router.createUrlTree(['/auth/login'])` (UrlTree, no redirección imperativa).

## Home autenticada

`HomePage` se suscribe a `currentUser$`; si hay usuario, muestra discretamente **"Hola, {name}"** junto a un enlace de cerrar sesión — sin dashboard todavía, tal como se pidió.

## Manejo de errores — `mapApiError`

`shared/utils/api-error.util.ts`. Traduce `HttpErrorResponse` a mensajes en español según `status`, con overrides por caso de uso (login sobreescribe `401`, register sobreescribe `409`). Evita repetir `if (status === 401)` en cada componente. Nunca expone `error.error?.title`/`.detail` del backend directamente — aunque hoy son textos seguros, no depender de eso a futuro.

## Seguridad — verificación

- **Token nunca en consola**: revisado (`grep console.` en todo `core/` y `features/auth`) — cero llamadas reales, solo un comentario que lo menciona como advertencia.
- **Password nunca persistida**: no existe ninguna escritura de `password` en `TokenStorageService` ni en ningún otro storage.
- **Header `Authorization` correcto**: verificado con test de interceptor + inspección del bundle compilado (`main.js` contiene la cadena `Authorization` y `auth_token`).
- **CORS real**: preflight `OPTIONS` desde `http://localhost:8100` (puerto de `ionic serve`) devuelve `204` con `Access-Control-Allow-Origin: http://localhost:8100`; un origen no permitido (`http://evil-site.example`) recibe `204` **sin** ese header — el navegador bloquearía la respuesta correctamente.

## Tests

**14 tests nuevos** (Karma/Jasmine, headless Chrome):

- `AuthService` (6): login guarda token y dispara `isAuthenticated$`, register no guarda token, logout limpia estado, `restoreSession` con `/me` 200/401/error de red (los tres casos, incluido `'unverified'`).
- `AuthInterceptor` (4): agrega Bearer con token, no agrega sin token, no agrega en `/auth/login` ni `/auth/register`.
- `authGuard` (3): permite con sesión autenticada, redirige (`UrlTree` a `/auth/login`) sin sesión, no decide mientras el estado sigue en `'unknown'`.

Mocks: `TokenStorageService` vía `jasmine.SpyObj`, HTTP vía `HttpClientTestingModule`/`HttpTestingController` — ningún test toca Ionic Storage real ni la API real.

## Backend regression

**40/40 tests del backend siguen en verde** (Stage 2-5), sin ningún cambio de código backend en esta etapa (solo se corrigió un despliegue Docker desactualizado — ver "Problems found").

## Documentación de flujo (visto en Swagger + curl real)

```
POST /api/auth/register (Origin: http://localhost:8100) -> 201
POST /api/auth/login                                     -> 200 + JWT
GET  /api/auth/me       (Authorization: Bearer <token>)  -> 200
```

Verificado contra PostgreSQL real en Docker; usuarios de prueba limpiados al finalizar.
