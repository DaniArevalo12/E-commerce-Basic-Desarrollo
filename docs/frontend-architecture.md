# Frontend architecture — Angular + Ionic foundation

## Stack real instalado

El proyecto se generó en Stage 1 con `ionic start mobile blank --type=angular --cordova`, que trae su propio pin de versiones (independiente del Angular CLI global instalado en el equipo). Lo que realmente corre en `mobile/package.json`:

| Paquete | Versión |
|---|---|
| `@angular/core` (y el resto de `@angular/*`) | 20.3.25 |
| `@angular/cli` / `@angular-devkit/build-angular` | 20.3.28 |
| `@ionic/angular` | ^8.0.0 |
| `typescript` | ~5.9.0 |
| Node (Volta, fijado en Stage 1) | 20.20.2 |

No se actualizó nada de esto en esta etapa — se construyó exactamente sobre lo que Stage 1 dejó instalado.

## Angular + Ionic + TypeScript, sin sustitutos

Framework: Angular. UI: componentes Ionic (`ion-header`, `ion-toolbar`, `ion-content`, `ion-button`, `ion-icon`, etc.) en todas las pantallas — cero HTML/CSS "genérico" en lugar de componentes Ionic. Lenguaje: TypeScript en todo el proyecto (`tsc --noEmit` sin errores). Nada de React/Vue ni una SPA sin Ionic.

## NgModules, no standalone — decisión deliberada

El scaffold de Stage 1 generó componentes con `standalone: false` explícito (estilo NgModule clásico: cada feature tiene su `XxxModule` + `XxxRoutingModule` + `XxxPage`, cargados vía `loadChildren` lazy). Esta etapa **mantiene ese mismo estilo** en las 6 features nuevas (home, auth, products, cart, orders, points) — no se mezcló con standalone components.

**Por qué**: migrar a standalone habría significado reescribir el scaffold ya aprobado en Stage 1 sin ningún beneficio funcional para esta prueba, y mezclar ambos estilos en el mismo proyecto (algunos módulos standalone, otros NgModule) es una inconsistencia real que complica el mantenimiento sin necesidad. La prioridad explícita de esta etapa es estabilidad y consistencia, no modernizar el estilo de componentes.

## Organización por features

```
src/app/
├── core/
│   ├── models/
│   │   └── api-error.model.ts       # forma real de ProblemDetails (backend Stage 3)
│   └── services/
│       └── api.service.ts           # baseUrl + HttpClient centralizados
├── features/
│   ├── home/       → HomePageModule       (/ redirige aquí)
│   ├── auth/       → AuthPageModule       (/auth)
│   ├── products/   → ProductsPageModule   (/products)
│   ├── cart/       → CartPageModule       (/cart)
│   ├── orders/     → OrdersPageModule     (/orders)
│   └── points/     → PointsPageModule     (/points)
└── app-routing.module.ts
```

**`core/guards/` y `core/interceptors/` no se crearon todavía.** Se documentan aquí como ubicación planeada, no como carpetas vacías: el `AuthGuard` y el interceptor JWT no tienen ningún propósito real hasta que exista login + almacenamiento de token (etapa de autenticación frontend) — crear las carpetas ahora solo para "completar el árbol" habría sido código muerto, exactamente lo que se pidió evitar. Lo mismo aplica a `shared/components`, `shared/pipes`, `shared/utils`: no existe todavía ningún componente/pipe/utilidad reutilizado entre features, así que no se inventó ninguno.

## `core/services/api.service.ts`

Centraliza `environment.apiUrl` y `HttpClient` para que las features futuras (`AuthService`, `ProductService`, `OrderService`) no repitan la URL base. Deliberadamente mínimo: solo `get<T>()`/`post<T>()`, porque ningún endpoint actual (Stage 3-5) usa `PUT`/`DELETE` — no se generalizó de más.

```ts
this.api.get<ProductResponse[]>('/products');   // -> GET {apiUrl}/products
```

## Routing

| Ruta | Módulo | Contenido esta etapa |
|---|---|---|
| `/` | — | Redirige a `/home` |
| `/home` | `HomePageModule` | "Merpes Shop" + CTA a `/products` |
| `/auth` | `AuthPageModule` | Placeholder ("Próximamente") |
| `/products` | `ProductsPageModule` | Placeholder |
| `/cart` | `CartPageModule` | Placeholder |
| `/orders` | `OrdersPageModule` | Placeholder |
| `/points` | `PointsPageModule` | Placeholder |

Todas las features se cargan con `loadChildren` (lazy loading real, verificado: cada una compila a su propio chunk — `features-auth-auth-module.js`, `features-products-products-module.js`, etc. — no van en el bundle principal).

## Environments — `localhost` vs `10.0.2.2`

| Archivo | `apiUrl` | Uso |
|---|---|---|
| `environment.ts` | `http://localhost:5080/api` | Desarrollo en navegador (`ionic serve`/`ng serve`), API en Docker expuesta en el host |
| `environment.prod.ts` | `http://localhost:5080/api` | Build de producción genérico (sin dominio real desplegado en esta prueba) |
| `environment.android.ts` | `http://10.0.2.2:5080/api` | **Preparado para el APK** — no usado todavía (Cordova no se agrega en esta etapa) |

**Por qué `10.0.2.2` y no `localhost`**: dentro del emulador de Android, `localhost` se refiere al propio dispositivo virtual, no a la máquina host donde corre Docker con la API. `10.0.2.2` es el alias estándar que el emulador de Android provee específicamente para alcanzar el host. Un dispositivo físico en la misma red WiFi necesitará en su lugar la IP de LAN real del host (no un valor fijo — se documentará como paso manual cuando se genere el APK).

Se agregó una configuración `android` en `angular.json` (`fileReplacements` swapeando a `environment.android.ts`), lista para usarse en la etapa de generación del APK vía `ng build --configuration android` — no se activa todavía porque la plataforma Android ni siquiera está agregada en el proyecto Cordova.

## HTTP foundation

`HttpClientModule` importado en `AppModule`. `ApiService` inyectable en cualquier feature futura. Ningún servicio funcional (`AuthService`, `ProductService`, `OrderService`) se creó todavía — corresponden a las etapas de autenticación/catálogo/carrito frontend.

## CORS (backend)

Se agregó una política CORS explícita en `GrupoMerpes.Api/Program.cs`, leída desde configuración (`Cors:AllowedOrigins`), **nunca `AllowAnyOrigin()`**:

- `appsettings.Development.json`: `http://localhost:8100` (puerto por defecto de `ionic serve`) y `http://localhost:4200` (`ng serve`).
- `appsettings.json` (base): lista vacía — sin orígenes configurados, la política no permite ninguno (falla segura, no silenciosamente abierta).
- Producción debe definir sus propios orígenes vía `Cors__AllowedOrigins` (variable de entorno), nunca heredar los de desarrollo.

El frontend todavía no hace ninguna petición HTTP real en esta etapa, pero la política ya queda lista y verificada (`dotnet build`/`dotnet test`, 40/40 tests siguen en verde) para cuando la próxima etapa la use.

## Mobile-first

Layout hecho con Flexbox simple (`display:flex; flex-direction:column`) sin breakpoints de escritorio — cada placeholder centra su contenido en pantalla completa (`min-height:70vh`), pensado primero para una pantalla de teléfono. Los componentes Ionic (`ion-content`, `ion-button expand="block"`) son responsivos por defecto sin configuración adicional.

## Preparación para Cordova

No se agregó la plataforma Android todavía (explícitamente fuera de alcance de esta etapa). Lo que sí queda listo:
- `environment.android.ts` + configuración `android` en `angular.json`.
- El proyecto sigue siendo un scaffold `--type=angular --cordova` intacto desde Stage 1 (no se removió ninguna configuración Cordova existente).

## Cleanup realizado

- Eliminado `src/assets/shapes.svg` (arte decorativo del contenido demo del blank template, sin ninguna referencia en el código tras reemplazar la Home).
- Reemplazado el contenido "Blank" / "Ready to create an app?" del template por la Home real ("Merpes Shop").
- `<title>` de `index.html` actualizado de "Ionic App" a "Merpes Shop".
- `src/theme/variables.scss` y `src/global.scss` se dejaron intactos: son la estructura oficial de theming de Ionic (paleta de colores, imports de CSS core), no contenido demo — no había nada genuinamente "de plantilla" que limpiar ahí.
