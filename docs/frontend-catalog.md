# Frontend catalog — Stage 8

Catálogo funcional consumiendo `GET /api/products` (Stage 4), reemplazando el placeholder de Stage 6.

## Modelo y servicio

`core/models/product.model.ts` — espejo exacto de `ProductResponse.cs` (id, name, description, price, imageUrl, isActive). `core/services/product.service.ts` — `getActiveProducts(): Observable<Product[]>`, usa `ApiService` (misma base URL centralizada, sin URLs repetidas). El backend ya filtra por `IsActive` (Stage 4); el frontend confía en esa respuesta sin re-filtrar.

## Formato de moneda COP

`shared/pipes/cop-currency.pipe.ts` — `Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })` en vez del `CurrencyPipe` de Angular (que exigiría registrar datos de locale `es-CO` vía `registerLocaleData()` en `main.ts`, un paso extra innecesario). `$189.900`, sin decimales — el peso colombiano no los usa en la práctica.

## Estados

`ProductsPage` maneja 4 estados explícitos (`'loading' | 'success' | 'empty' | 'error'`), mismo patrón que `LoginPage`/`RegisterPage` de Stage 7:

- **loading**: `ion-spinner` + texto.
- **success**: grid responsivo (`ion-grid`/`ion-row`/`ion-col size="12" size-md="6" size-lg="4"` — una columna en móvil, más columnas en pantallas grandes) de `ion-card` con imagen, nombre, descripción y precio.
- **empty**: catálogo vacío es un resultado válido (no un error) — mensaje "No hay productos disponibles en este momento.", sin botón de reintento (no hay nada que reintentar).
- **error**: mensaje amigable vía `mapApiError` (reutilizado de Stage 7, sin duplicar `if (status === ...)`) + botón "Reintentar" que vuelve a llamar `loadProducts()`. Nunca se muestra el error crudo del backend.

## Sin carrito todavía — decisión de alcance

Las tarjetas de producto son de solo lectura esta etapa (nombre/descripción/precio/imagen), sin botón "Agregar al carrito": esa interacción pertenece a la feature de carrito (próxima etapa), que no existe todavía. La "interfaz mínima preparada" para esa etapa es `core/models/product.model.ts` + `ProductService.getActiveProducts()` — el carrito los reutilizará directamente sin ningún cambio, ya expuestos como servicios `providedIn: 'root'`.

## Tests

**10 tests nuevos** (24 en total con Stage 6-7): `ProductService` (2: GET correcto, catálogo vacío), `ProductsPage` (5: loading/success/empty/error + reintento), `CopCurrencyPipe` (3: formato con miles, null/undefined, cero).

## Validación contra Docker/PostgreSQL real

- `GET /api/products` (Docker) devuelve exactamente los 3 productos del seed, precios idénticos byte a byte a los de PostgreSQL (`189900.00`/`149900.00`/`349900.00`).
- Producto temporal `IsActive=false` insertado directamente por SQL → **no aparece** en la respuesta; limpiado al finalizar.
- CORS real desde `ionic serve` (puerto 8100): preflight `OPTIONS /api/products` → `204` + `Access-Control-Allow-Origin` correcto; `GET` real con `Origin: http://localhost:8100` → `200` con el header CORS presente.
- Bundle de `ionic serve` inspeccionado: el módulo de `products` pasó de 9 KB (placeholder de Stage 6) a 21.6 KB de código real (`getActiveProducts`, `copCurrency`, los mensajes de cada estado, todos presentes).
- Regresión backend: **40/40 tests siguen en verde**, sin ningún cambio de código backend en esta etapa.

## Problema heredado encontrado y corregido

Revisando los módulos de features antes de dar por cerrada la etapa (según lo pedido), se encontró que **`FormsModule` estaba importado sin usarse** en `cart.module.ts`, `home.module.ts`, `orders.module.ts` y `points.module.ts` — arrastrado desde el scaffold de Stage 6, que copió el patrón de importación del template "home" original de Ionic (que sí usa `ngModel`) a cada placeholder nuevo, sin verificar si realmente hacía falta. Ninguno de esos templates usa `ngModel`/`[(ngModel)]`. Se eliminó el import en los 4 archivos — cambio acotado (solo esa línea en cada módulo), sin tocar routing, componentes ni templates. Verificado que `tsc --noEmit`, `ng build --configuration production` y los 24 tests de Karma siguen limpios tras el cambio.

## Files created/modified

```
mobile/src/app/
├── core/models/product.model.ts (nuevo)
├── core/services/product.service.ts, product.service.spec.ts (nuevo)
├── shared/pipes/cop-currency.pipe.ts, .spec.ts (nuevo)
├── features/products/products.page.{ts,html,scss}, .spec.ts, products.module.ts (modificado/nuevo)
└── features/{cart,home,orders,points}/*.module.ts (modificado: FormsModule muerto eliminado)
docs/frontend-catalog.md (nuevo)
```
