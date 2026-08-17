# Merpes Shop — E-commerce Básico (Prueba Técnica Full Stack .NET)

Aplicación móvil híbrida de e-commerce construida con **Ionic + Cordova + Angular + TypeScript**, con backend propio en **ASP.NET Core .NET 6 + EF Core + PostgreSQL**, contenerizado con **Docker Compose**. Incluye autenticación JWT, catálogo, carrito, checkout con pricing server-authoritative, y un módulo de simulación de puntos de comisión (ejercicio de análisis del enunciado).

> Prueba técnica para GrupoMerpes — Desarrollador Full Stack. El backend es opcional según el enunciado; se implementó completo en .NET porque el PDF indica que "se valorará si está hecha en .NET".

---

## Índice

- [Resumen funcional](#resumen-funcional)
- [Stack tecnológico](#stack-tecnológico)
- [Estructura del repositorio](#estructura-del-repositorio)
- [Arquitectura y decisiones clave](#arquitectura-y-decisiones-clave)
- [Prerrequisitos](#prerrequisitos)
- [Puesta en marcha — Backend + Base de datos (Docker)](#puesta-en-marcha--backend--base-de-datos-docker)
- [Puesta en marcha — Frontend (Ionic/Angular)](#puesta-en-marcha--frontend-ionicangular)
- [Credenciales de prueba](#credenciales-de-prueba)
- [Endpoints de la API](#endpoints-de-la-api)
- [Módulo de puntos — Prueba de análisis](#módulo-de-puntos--prueba-de-análisis)
- [Generación del APK (Cordova + Android)](#generación-del-apk-cordova--android)
- [Testing](#testing)
- [Variables de entorno](#variables-de-entorno)
- [Documentación extendida](#documentación-extendida)
- [Checklist de cumplimiento del enunciado](#checklist-de-cumplimiento-del-enunciado)

---

## Resumen funcional

| Pantalla | Descripción |
|---|---|
| **Login** | Email + contraseña, enlace a registro |
| **Registro** | Nombre, email, contraseña, validaciones reactivas (formato de email, longitud mínima, email duplicado detectado por el backend) |
| **Catálogo** | 3 productos reales desde PostgreSQL (nombre, imagen dummy, precio en COP), botón "Agregar al carrito" |
| **Carrito** | Productos agregados, control de cantidades, total calculado, "Finalizar compra"; si el usuario no está autenticado, redirige automáticamente a Login |
| **Confirmación de compra** | Mensaje "¡Compra exitosa!" y detalle del pedido, persistido realmente en PostgreSQL (no mock) |
| **Simulador de puntos** | Pantalla `/points`, calcula puntos por cuota en pesos + cuota en unidades según las reglas del enunciado (ver sección dedicada) |

**Seguridad de pricing:** el frontend nunca envía precios ni totales al backend al crear un pedido — solo `productId` y `quantity`. El backend es la única fuente de verdad del precio, snapshoted en `OrderItems.UnitPrice` en el momento de la compra.

---

## Stack tecnológico

**Mobile**
- Ionic 8 + Angular 20 (NgModules, sin standalone components) + TypeScript
- Cordova (no Capacitor) — `cordova-android` 15.1.0
- RxJS (`BehaviorSubject`) para estado reactivo (auth, carrito) — sin NgRx
- `@ionic/storage-angular` para persistencia del JWT
- Karma + Jasmine para testing

**Backend**
- ASP.NET Core .NET 6 (mantenido junto a .NET 10 preinstalado en el entorno, sin tocarlo)
- Entity Framework Core 6.0.29 + Npgsql (PostgreSQL provider)
- JWT (HMAC-SHA256) + `PasswordHasher<T>` (no ASP.NET Identity completo)
- Swagger / OpenAPI
- xUnit (tests unitarios + de integración con `WebApplicationFactory`)

**Infraestructura**
- Docker + Docker Compose (PostgreSQL 16 + API contenerizados; el frontend corre fuera de Docker)
- Git

---

## Estructura del repositorio

```
merpes-ecommerce/
├── mobile/                          # Ionic + Angular + Cordova
│   ├── src/app/
│   │   ├── core/                    # services, guards, interceptors, models
│   │   ├── shared/                  # pipes y utilidades compartidas
│   │   └── features/
│   │       ├── home/
│   │       ├── auth/                 # login, register
│   │       ├── products/             # catálogo
│   │       ├── cart/                 # carrito + checkout
│   │       ├── orders/               # confirmación de pedido
│   │       └── points/               # simulador de puntos (dominio puro + UI)
│   ├── config.xml                    # manifest Cordova
│   ├── resources/                    # íconos/splash fuente (Cordova)
│   └── platforms/android/            # generado por `cordova platform add` (no versionado)
│
├── backend/
│   ├── GrupoMerpes.Api/
│   │   ├── Entities/, Data/, Dtos/, Services/, Controllers/, Configuration/, Middleware/
│   │   └── Migrations/
│   └── GrupoMerpes.Api.Tests/        # 40 tests (unit + integration)
│
├── docs/                             # documentación técnica por etapa
│   ├── database.md
│   ├── authentication.md
│   ├── products-api.md
│   ├── orders-api.md
│   ├── frontend-architecture.md
│   ├── frontend-authentication.md
│   ├── frontend-catalog.md
│   ├── frontend-cart.md
│   ├── frontend-points.md
│   └── apk.md                        # guía completa de build Android/emulador
│
├── docker-compose.yml                # db (Postgres) + api
├── .env.example
└── README.md
```

---

## Arquitectura y decisiones clave

- **Server-authoritative pricing**: los DTOs de creación de pedido (`CreateOrderItemRequest`) solo aceptan `productId` y `quantity` — estructuralmente no hay forma de que el cliente envíe un precio.
- **Migraciones explícitas**: no se llama `Database.Migrate()` en el arranque; el esquema se aplica con `dotnet ef database update` de forma deliberada y reproducible.
- **`OrderItems.Subtotal` es una columna calculada por PostgreSQL** (`GENERATED ALWAYS AS (Quantity * UnitPrice) STORED`), no confía en que ningún cliente la calcule bien.
- **CORS explícito**: allow-list de orígenes (`http://localhost:8100`, `:4200`, y `http://localhost` para el WebView de Cordova en Android) — nunca `AllowAnyOrigin`.
- **NgModules + lazy loading**, sin standalone components ni NgRx: se mantiene la arquitectura simple y consistente con el resto del proyecto.
- **`.NET 6` fijado deliberadamente** (no la última versión LTS) para no forzar upgrades sin razón técnica; conviven en la máquina de desarrollo junto a .NET 10 sin conflicto.

Cada decisión de arquitectura no evidente en el código está documentada en `docs/`.

---

## Prerrequisitos

| Herramienta | Versión usada |
|---|---|
| Node.js | 20/24 (recomendado vía [Volta](https://volta.sh/)) |
| Ionic CLI / Cordova CLI | últimas vía `npx` (no requiere instalación global) |
| .NET SDK | 6.0.x |
| Docker Desktop | con Docker Compose v2 |
| JDK | 17 (Temurin) — solo si vas a generar el APK |
| Android SDK + Android Studio | solo si vas a generar/probar el APK — ver [`docs/apk.md`](docs/apk.md) |

---

## Puesta en marcha — Backend + Base de datos (Docker)

```bash
# 1. Clonar el repositorio
git clone https://github.com/DaniArevalo12/E-commerce-Basic-Desarrollo.git
cd E-commerce-Basic-Desarrollo

# 2. Configurar variables de entorno
cp .env.example .env
# .env ya trae valores de desarrollo local funcionales (no son secretos reales) —
# solo hace falta copiarlo, no es necesario editarlo para correr en local.

# 3. Levantar PostgreSQL + API
docker compose up -d --build

# 4. Aplicar migraciones (crea el esquema + siembra los 3 productos)
cd backend/GrupoMerpes.Api
dotnet tool restore
dotnet tool run dotnet-ef database update
cd ../..
```

Verificar que la API responde:

```bash
curl http://localhost:5080/api/products
```

Swagger disponible en `http://localhost:5080/swagger`.

---

## Puesta en marcha — Frontend (Ionic/Angular)

```bash
cd mobile
npm install
npx ionic serve
```

Por defecto corre en `http://localhost:8100` y apunta a `http://localhost:5080/api` (`src/environments/environment.ts`).

Para generar y probar el **APK Android** (Cordova + emulador), ver la guía completa y reproducible en [`docs/apk.md`](docs/apk.md) — incluye instalación del SDK, creación del AVD, build, instalación con `adb`, y solución a cada problema encontrado durante el proceso.

---

## Credenciales de prueba

No hay usuarios demo sembrados por diseño (el seed solo crea productos — la contraseña debe pasar por el flujo real de hash). Para probar la app:

1. Usar la pantalla **Registro** desde la Home de la app, o
2. `POST /api/auth/register` directamente contra la API

---

## Endpoints de la API

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| `POST` | `/api/auth/register` | No | Registro de usuario |
| `POST` | `/api/auth/login` | No | Login, devuelve JWT |
| `GET`  | `/api/auth/me` | Sí (Bearer) | Datos del usuario autenticado |
| `GET`  | `/api/products` | No | Catálogo de productos activos |
| `POST` | `/api/orders` | Sí (Bearer) | Crea un pedido (`productId` + `quantity` únicamente; precio y total los calcula el backend) |
| `GET`  | `/api/orders/{id}` | Sí (Bearer) | Detalle de un pedido propio |

Documentación detallada de contratos, DTOs y casos de error en [`docs/products-api.md`](docs/products-api.md), [`docs/orders-api.md`](docs/orders-api.md) y [`docs/authentication.md`](docs/authentication.md).

---

## Módulo de puntos — Prueba de análisis

El enunciado pide un módulo que simule los puntos ganados por cumplimiento de cuota en pesos y en unidades. Implementado como:

```
points-rules.config.ts   → solo datos (cuotas, tramos, valor del punto), cero lógica
        ↓
points-calculator.ts     → función pura, cero dependencias de Angular/Ionic
        ↓
points.page.ts           → UI, llama exclusivamente a calculatePoints()
```

`points-calculator.ts` no importa nada de `@angular/*` — se testea sin `TestBed`.

**Reglas implementadas** (cuota total $11.000.000 en pesos / 6.000 unidades):

| Cumplimiento en pesos | Puntos | | Unidades vendidas | Puntos |
|---|---|---|---|---|
| ≥ 80% | 100 | | ≥ 4.000 | 150 |
| 50%–79,99% | 70 | | 2.000–3.999 | 100 |
| 30%–49,99% | 40 | | 1.000–1.999 | 50 |
| 10%–29,99% | 20 | | 0–999 | 0 *(ver DEC-01)* |
| < 10% | 0 | | | |

**Salida:** puntos por cumplimiento en pesos, puntos por cumplimiento en unidades, y total combinado (+ valor equivalente en COP, a $1.500/punto) — los tres datos que pide el enunciado.

### Ambigüedades del enunciado original, resueltas y documentadas (no ignoradas)

- **DEC-01**: el PDF dice literalmente *"-999 productos vendidos = 100 puntos"*, lo cual le daría el mismo puntaje al peor desempeño posible que a vender 2.000–3.999 unidades, contradiciendo el patrón de la escala en pesos. Se adoptó **0 puntos** para ese tramo, dejando el valor original comentado en el código para revertir con un cambio de una línea si se prefiere la lectura literal. Detalle completo en [`docs/frontend-points.md`](docs/frontend-points.md).
- **AMB-01**: los tramos "3.999 a 2.000 = 100 pts" y "2.999 a 1.000 = 50 pts" se solapan en 2.000–2.999. Se resolvió evaluando cada tramo solo por su mínimo, de mayor a menor (el primero que se alcanza gana) — determinista, sin inventar un número que no está en el enunciado.
- **AMB-04**: el enunciado no aclara qué pasa por encima del 100% de cumplimiento; se adoptó que el tramo más alto no tiene techo (sobre-cumplir nunca da menos puntos que cumplir justo al límite).

---

## Generación del APK (Cordova + Android)

Resumen rápido (guía completa con solución a cada problema real encontrado en [`docs/apk.md`](docs/apk.md)):

```bash
cd mobile
npm install
npx ionic integrations enable cordova     # solo la primera vez
npx cordova platform add android          # solo la primera vez / si platforms/ no existe
npx ng build --configuration=android
npx cordova build android --debug
```

APK generado en:

```
mobile/platforms/android/app/build/outputs/apk/debug/app-debug.apk
```

Instalación en un emulador/dispositivo:

```bash
adb install -r mobile/platforms/android/app/build/outputs/apk/debug/app-debug.apk
```

> La app Android usa `http://10.0.2.2:5080/api` (no `localhost`) para llegar a la API corriendo en Docker en el host — `10.0.2.2` es la dirección estándar del Android Emulator hacia el host. Ver `docs/apk.md` para el detalle de cómo se configuró (`environment.android.ts`, `angular.json`) y por qué.

El APK fue validado de punta a punta en un Android Emulator real (Pixel 5, API 34): instalación, apertura, catálogo, login/registro, carrito, checkout (pedido persistido en PostgreSQL), simulador de puntos y logout — todos verificados funcionando contra la API real, no en un entorno simulado.

---

## Testing

**Backend — 40/40 tests**

```bash
cd backend
dotnet test GrupoMerpes.Api.Tests/GrupoMerpes.Api.Tests.csproj
```

Unitarios (servicios, cálculo de totales, hashing) + integración (`WebApplicationFactory` + EF Core InMemory: endpoints completos, incluyendo casos de error — email duplicado, credenciales inválidas, producto inexistente, acceso no autorizado).

**Frontend — 85/85 tests**

```bash
cd mobile
npx ng test --watch=false --browsers=ChromeHeadless
```

Incluye el módulo de puntos probado exhaustivamente (33 tests): límites exactos de cada tramo, la zona de solape de AMB-01 en tres puntos distintos, determinismo, no-mutación del input.

**Build de producción**

```bash
cd mobile
npx tsc --noEmit
npx ng build --configuration production
```

---

## Variables de entorno

Ver [`.env.example`](.env.example) — nunca se versiona un `.env` real. Valores de desarrollo local incluidos por defecto (no son secretos de producción):

| Variable | Uso |
|---|---|
| `POSTGRES_DB` / `POSTGRES_USER` / `POSTGRES_PASSWORD` | Credenciales del contenedor PostgreSQL |
| `ConnectionStrings__DefaultConnection` | Cadena de conexión que usa la API dentro de Docker Compose |
| `Jwt__Key` / `Jwt__Issuer` / `Jwt__Audience` / `Jwt__ExpiresMinutes` | Configuración de emisión/validación de JWT |
| `API_BASE_URL` | URL base que usa el frontend para llamar a la API |

---

## Documentación extendida

Cada etapa del desarrollo dejó documentación técnica dedicada en `docs/`:

- [`docs/database.md`](docs/database.md) — modelo de datos, migraciones, decisión DEC-01
- [`docs/authentication.md`](docs/authentication.md) — JWT, hashing, claims
- [`docs/products-api.md`](docs/products-api.md) — contrato del catálogo
- [`docs/orders-api.md`](docs/orders-api.md) — contrato de pedidos, pricing server-authoritative
- [`docs/frontend-architecture.md`](docs/frontend-architecture.md) — estructura Angular/Ionic, servicios, guards
- [`docs/frontend-authentication.md`](docs/frontend-authentication.md) — login/registro en el frontend
- [`docs/frontend-catalog.md`](docs/frontend-catalog.md) — catálogo en el frontend
- [`docs/frontend-cart.md`](docs/frontend-cart.md) — carrito y checkout
- [`docs/frontend-points.md`](docs/frontend-points.md) — módulo de puntos completo, con DEC-01/AMB-01/AMB-04 detallados
- [`docs/apk.md`](docs/apk.md) — build Android/Cordova, entorno, emulador, y solución a cada problema real encontrado

---

## Checklist de cumplimiento del enunciado

| Requisito del PDF | Estado |
|---|---|
| App híbrida Ionic + Cordova + Angular + TypeScript | ✅ |
| Catálogo de 3 productos (nombre, imagen, precio) | ✅ |
| Agregar al carrito | ✅ |
| Registro e inicio de sesión | ✅ (JWT real) |
| Simular proceso de compra | ✅ (pedido persistido en PostgreSQL, no mock) |
| Pantalla Login (email/contraseña + enlace a registro) | ✅ |
| Pantalla Registro (nombre/email/contraseña + validaciones) | ✅ |
| Pantalla Carrito (productos, total, finalizar compra, redirigir a Login si no autenticado) | ✅ |
| Pantalla Confirmación de compra | ✅ |
| Navegación funcional entre pantallas | ✅ |
| APK funcional entregada | ✅ (validada en Android Emulator real) |
| Backend (opcional) — se valora si es .NET | ✅ .NET 6 + EF Core + PostgreSQL + JWT |
| Manejo de usuarios y productos | ✅ |
| UI con componentes Ionic, simple y consistente | ✅ |
| Repositorio Git con código fuente | ✅ |
| Prueba de análisis — módulo de puntos | ✅ (pesos, unidades y total combinado; ambigüedades documentadas) |

---

**Autor:** Daniel Arévalo — prueba técnica para GrupoMerpes.
