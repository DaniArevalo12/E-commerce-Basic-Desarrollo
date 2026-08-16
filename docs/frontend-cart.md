# Frontend cart — Stage 9

Carrito funcional de extremo a extremo: `/products` ("Agregar al carrito") → `CartService` (memoria) → `/cart` (real) → `POST /api/orders` (Stage 5) → `/orders/:id` (confirmación).

## Arquitectura del carrito

`core/services/cart.service.ts`, `providedIn: 'root'` (singleton de toda la app, igual que `AuthService`). Reutiliza directamente `Product` de Stage 8 — no existe un `CartProduct` ni una copia de sus campos; `CartItem` es simplemente `{ product: Product; quantity: number }`.

## Estado en memoria — por qué no se persiste

`BehaviorSubject<CartItem[]>`, sin Ionic Storage/localStorage. El blueprint no lo exige explícitamente para esta prueba, y persistir un carrito con precios de catálogo "congelados" entre sesiones introduciría una fuente de verdad adicional que sincronizar sin necesidad real: el precio que importa siempre es el que el backend confirma al crear el pedido (ver "Server-authoritative pricing" abajo), no el que el carrito recuerde de una sesión anterior. El carrito se reinicia al recargar la app — comportamiento aceptado para el alcance de esta prueba.

## Operaciones

| Método | Comportamiento |
|---|---|
| `addProduct(product)` | Si no existe línea para ese producto, la crea con cantidad 1; si ya existe, incrementa |
| `increment(productId)` | +1 |
| `decrement(productId)` | −1, sin bajar de 1 — en cantidad 1, el botón "−" no hace nada (no elimina la línea implícitamente) |
| `removeProduct(productId)` | Elimina la línea — acción explícita y separada de decrementar |
| `clear()` | Vacía el carrito |
| `getItems()` | Snapshot síncrono del arreglo actual |
| `items$` / `itemCount$` / `total$` | Observables: lista completa, suma de cantidades, suma de `cantidad × Product.Price` |
| `buildCreateOrderRequest()` | Único punto donde el carrito se traduce al contrato que espera el backend — ver siguiente sección |

## Catálogo — "Agregar al carrito"

`ProductsPage.addToCart(product)` llama a `cartService.addProduct(product)` y muestra un `ion-toast` de confirmación ("{nombre} se agregó al carrito."). Los 4 estados del catálogo (`loading`/`success`/`empty`/`error`, Stage 8) quedan intactos — el botón solo existe dentro de la tarjeta del estado `success`.

## Pantalla `/cart`

Reemplaza el placeholder de Stage 6: lista (`ion-list`/`ion-item`) con imagen, nombre, precio unitario, subtotal por línea (`cantidad × precio`, calculado en el template — no hay un método de servicio dedicado para un cálculo tan trivial), controles `+`/`−` (mínimo 40×40px, tamaño táctil), botón eliminar por línea, botón "Vaciar" en el toolbar, total del carrito, estado de carrito vacío con CTA a `/products`.

## Autenticación — `/cart` ahora está protegida

**Hallazgo corregido en esta etapa:** desde Stage 6/7, `/cart` no tenía `canActivate: [authGuard]` — solo `/orders` lo tenía. El blueprint (Fase G, aprobado en la etapa de diseño) es explícito: *"agregar productos al catálogo no exige sesión, pero entrar a `/cart` sí."* Se agregó `canActivate: [authGuard]` a la ruta `/cart` en `app-routing.module.ts`, reutilizando el guard existente de Stage 7 sin ningún mecanismo nuevo.

## Finalizar compra — contrato con `POST /api/orders`

`CartService.buildCreateOrderRequest()` genera **exclusivamente**:

```json
{ "items": [{ "productId": "...", "quantity": 2 }] }
```

Nunca `unitPrice`, `subtotal`, `total` ni `userId` — esas propiedades **no existen** en `CreateOrderItemRequest`/`CreateOrderRequest` (`core/models/order.model.ts`, espejo exacto del DTO real del backend), así que no hay nada que "limpiar": nunca se pudieron enviar. El backend (Stage 5) sigue siendo la única autoridad sobre propietario del pedido (JWT), disponibilidad del producto, precio, subtotal y total.

Verificado con un test dedicado (`order.service.spec.ts`) que inspecciona el JSON serializado que realmente viaja por HTTP y falla si contiene `price`, `subtotal`, `total` o `userId` en cualquier variante de mayúsculas — y con curl real contra la API en Docker enviando `unitPrice: 1` deliberadamente (ver "Validación real").

## Resultado de compra

`CartPage.checkout()`:

1. Si ya está `submitting`, no hace nada (evita doble creación por doble toque).
2. `POST /api/orders` con el request de `buildCreateOrderRequest()`.
3. **201** → el carrito se vacía **solo aquí**, después de confirmar el éxito → navega a `/orders/:id` (ruta nueva de esta etapa en `OrdersPage`, que hace `GET /api/orders/{id}` y muestra la confirmación: ítems, precios, total).
4. **Error** (400/401/404/red) → el carrito **no se toca**, se muestra un mensaje amigable vía `mapApiError` (con overrides: `404` → "Uno o más productos ya no están disponibles. Actualiza tu carrito.").

## Errores y UX

Reutiliza `mapApiError` de Stage 7 — sin `if (status === ...)` repetido. Estados explícitos `'idle' | 'submitting' | 'error'` en `CartPage`, botón "Finalizar compra" deshabilitado durante `submitting` con `ion-spinner`.

## Problema heredado encontrado y corregido: `logout()` no vaciaba el carrito

Al implementar `CartService` como singleton de toda la app (Stage 9), se detectó que `AuthService.logout()` (Stage 7) no lo vaciaba. En el mismo dispositivo, si el Usuario A agregaba productos y cerraba sesión, el Usuario B que iniciara sesión después vería el carrito de A — un carrito es personal, no debe sobrevivir a un cambio de sesión. Corregido inyectando `CartService` en `AuthService` y llamando `cartService.clear()` dentro de `logout()`. Cambio acotado (una dependencia + una línea), verificado con un test dedicado y sin romper ningún test existente.

## Tests

**22 tests nuevos** (46 en total): `CartService` (10: agregar, agregar duplicado, incrementar, decrementar, no bajar de 1, eliminar, vaciar, `itemCount$`, `total$`, `buildCreateOrderRequest` sin precios), `ProductsPage` (+1: `addToCart` delega en el servicio y muestra el toast), `CartPage` (8: vacío, render de items, incrementar/decrementar, eliminar, vaciar, checkout exitoso, checkout fallido conserva el carrito, botón bloqueado durante el envío), `OrderService` (3: POST/GET correctos + verificación explícita de ausencia de precios en el body serializado), `AuthService` (actualizado: `logout()` también vacía el carrito).

## Validación real contra Docker/PostgreSQL

Flujo completo con `curl` contra la API real en Docker (payload idéntico al que genera `CartService.buildCreateOrderRequest()`):

1. Register + login de un usuario de prueba.
2. `GET /products` → 3 productos reales.
3. `POST /orders` con `{"items":[{"productId":"...Aria","quantity":2},{"productId":"...Nordic","quantity":1}]}` → **201**, `total: 529700.00` (= 2×189900 + 1×149900, exacto).
4. `GET /orders/{id}` (lo que hace `OrdersPage` tras el checkout) → mismos datos.
5. Verificado directamente en PostgreSQL: `Orders.Total = 529700.00`, `OrderItems` con `UnitPrice`/`Subtotal` correctos.
6. **Precio histórico**: se cambió `Product.Price` de Aria a `209900` directamente en PostgreSQL *después* de crear el pedido → `GET /orders/{id}` siguió devolviendo `unitPrice: 189900` (el precio del catálogo cambió, el del pedido no).
7. **Manipulación de precio**: un nuevo `POST /orders` con `unitPrice: 1, total: 1, subtotal: 1` en el body → el backend los ignoró por completo y usó el precio real vigente (`209900`, tras el cambio del punto 6).
8. Todos los datos de prueba (usuario, pedidos, items) limpiados; precio de Aria revertido a `189900`.

`ionic serve` (puerto 8100): `/cart` responde 200 vía SPA fallback; bundle de `cart` inspeccionado (30 KB, código real: `buildCreateOrderRequest`, `checkout`, `Finalizar compra`, `Tu carrito está vacío`); preflight CORS para `POST /api/orders` con el header `Authorization` → `204` correcto.

## Regresión

- **Backend: 40/40 tests en verde** (sin cambios de código backend en esta etapa).
- **Frontend: 46/46 tests en verde** (24 previos + 22 nuevos).
- `tsc --noEmit`: limpio. `ng build --configuration production`: 0 errores, 0 warnings.

## Decisiones técnicas

- **`SharedModule` nuevo** (`shared/shared.module.ts`): un pipe solo puede declararse en un NgModule; `CopCurrencyPipe` ahora lo necesitan `ProductsPageModule` y `CartPageModule` (y `OrdersPageModule`), así que se movió ahí y los tres lo importan — patrón estándar de Angular, no una abstracción nueva.
- **`OrdersPage` ampliada mínimamente** (`/orders/:id`) para mostrar la confirmación de compra real, en vez de navegar a un placeholder inútil tras el checkout — el listado completo "Mis pedidos" sigue fuera de alcance.
- **Subtotal por línea calculado en el template**, no en el servicio — es `cantidad × precio`, no amerita un método dedicado.
- **Sin persistencia del carrito** — decisión de alcance documentada arriba.

## Files created/modified

```
mobile/src/app/
├── core/models/order.model.ts (nuevo)
├── core/services/cart.service.ts, .spec.ts (nuevo)
├── core/services/order.service.ts, .spec.ts (nuevo)
├── core/services/auth.service.ts, .spec.ts (modificado: logout() vacia el carrito)
├── shared/shared.module.ts (nuevo)
├── features/products/{products.page.ts,html,module.ts}, products.page.spec.ts (modificado)
├── features/cart/{cart.page.ts,html,scss,module.ts} (reescrito), cart.page.spec.ts (nuevo)
├── features/orders/{orders.page.ts,html,scss,module.ts,orders-routing.module.ts} (modificado: ruta :id)
└── app-routing.module.ts (modificado: authGuard en /cart)
docs/frontend-cart.md (nuevo)
```
