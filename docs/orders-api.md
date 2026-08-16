# Orders API

## Endpoints

| Método | Ruta | Autenticación |
|---|---|---|
| `POST` | `/api/orders` | **Requerida** (`[Authorize]` a nivel de controller) |
| `GET` | `/api/orders/{id}` | **Requerida** |

`/api/products`, `/api/auth/register` y `/api/auth/login` siguen públicos sin cambios; `/api/auth/me` sigue protegido. Verificado en `swagger.json`: `security=true` únicamente en los endpoints que realmente llevan `[Authorize]`.

## Security: server-authoritative pricing

**El cliente nunca es autoridad sobre el precio.** `CreateOrderItemRequest` solo tiene `productId` y `quantity` — no existen propiedades `unitPrice`, `subtotal`, `total` ni `userId` en el DTO, así que aunque el cliente las envíe en el JSON, el model binder de ASP.NET Core simplemente las ignora (no hay nada que "sanear": nunca llegaron a existir como propiedades de negocio).

Para cada producto del pedido:
1. `OrderService` consulta `Product.Price` en PostgreSQL en el instante de la creación.
2. `OrderItem.UnitPrice` se asigna desde ese valor real, nunca desde el request.
3. `Order.Total` se deriva sumando `Quantity × UnitPrice` de esos mismos precios reales.

Verificado manualmente contra la API real: un request que incluye `"unitPrice": 1, "total": 1` sobre un producto de `$189.900` devuelve un pedido creado con `unitPrice: 189900.00` y `total: 379800.00` (2 unidades) — el intento de manipulación no tiene ningún efecto.

## Request — `POST /api/orders`

```json
{
  "items": [
    { "productId": "8f14e1a0-0000-4000-8000-000000000001", "quantity": 2 }
  ]
}
```

Validaciones (DataAnnotations, `ModelState` → `400` si fallan, igual que en Stage 3):
- `items`: requerido, mínimo 1 elemento.
- `quantity`: entre 1 y 100 (límite arbitrario documentado para evitar abuso obvio; no existe un requisito de negocio que justifique un valor distinto en esta prueba).

Validaciones de negocio (en `OrderService`, no en `ModelState`):
- Cada `productId` debe existir **y** estar activo — si no, se rechaza el pedido **completo** (nunca un pedido parcial).

## Duplicados

Si el request contiene el mismo `productId` más de una vez (p. ej. producto A ×2 y producto A ×3 en items separados), `OrderService` los **consolida en una sola línea** (`producto A ×5`) antes de crear los `OrderItem`, agrupando por `productId` y sumando `quantity`. Es el comportamiento esperado de un carrito real: agregar el mismo producto dos veces suma cantidad, no crea líneas duplicadas.

## Response — `201 Created`

```json
{
  "id": "61b6ebf3-45ab-40f1-bdb9-18e409161025",
  "status": "Confirmed",
  "createdAtUtc": "2026-08-16T05:41:25.591815Z",
  "total": 379800.00,
  "items": [
    {
      "productId": "8f14e1a0-0000-4000-8000-000000000001",
      "productName": "Audifonos Inalambricos Aria",
      "quantity": 2,
      "unitPrice": 189900.00,
      "subtotal": 379800.00
    }
  ]
}
```

`status` inicial es siempre `Confirmed` (reutilizando el enum `OrderStatus` existente desde Stage 2): la compra es simulada, no hay pasarela de pago real ni un estado "pendiente de pago" que tenga sentido para esta prueba.

## `GET /api/orders/{id}` — ownership

La consulta filtra `Id == orderId AND UserId == authenticatedUserId` **en la misma expresión LINQ**, no con un `SingleOrDefault` por `Id` seguido de una comprobación en memoria — un pedido ajeno nunca llega a materializarse.

Si el pedido no existe, o existe pero pertenece a otro usuario, la respuesta es **`404` en ambos casos** — nunca `403`. Revelar "existe pero no es tuyo" (403) confirmaría al atacante que el ID de pedido es válido; `404` uniforme no da esa información. Verificado manualmente: Usuario B recibe `404` al intentar `GET` sobre un pedido real de Usuario A.

## Precio histórico (snapshot)

`OrderItem.UnitPrice` es el precio en el momento de la compra. `GET /api/orders/{id}` **nunca** vuelve a leer `Product.Price` para reconstruir el precio — solo usa `OrderItem.UnitPrice`, ya persistido. Verificado manualmente: se creó un pedido con `Audífonos Aria` a `$189.900`, se cambió `Product.Price` a `$209.900` directamente en PostgreSQL, y `GET /api/orders/{id}` siguió devolviendo `unitPrice: 189900.00` — el precio de catálogo cambió, el del pedido no.

## Errores

| Código | Cuándo |
|---|---|
| `201` | Pedido creado |
| `400` | `items` vacío, `quantity` ≤ 0 o > 100, request malformado |
| `401` | JWT ausente o inválido |
| `404` (POST) | Uno o más productos no existen o están inactivos |
| `404` (GET) | El pedido no existe, o existe pero no pertenece al usuario autenticado |

`404` se usa deliberadamente en ambos casos (POST y GET) por la misma razón: es la respuesta más honesta sin revelar de más — "ese producto/pedido no está disponible para esta operación", sin distinguir "no existe" de "no es tuyo/no está activo".

## PostgreSQL behavior

Verificado manualmente contra el contenedor real (no solo con tests InMemory):
- `Order` y `OrderItem` se crean correctamente, con las FK (`OrderId`, `ProductId`) apuntando a filas reales.
- La columna calculada `OrderItems.Subtotal` (`GENERATED ALWAYS AS (Quantity * UnitPrice) STORED`, de Stage 2) se computó correctamente: `2 × 189900.00 = 379800.00`.
- Los datos de prueba (usuarios, pedidos, un producto inactivo temporal) se limpiaron al finalizar; el seed de 3 productos quedó intacto.

## Tests

**16 tests nuevos** (40 en total con Stage 2-4), vía `WebApplicationFactory` + EF Core InMemory: sin token (401×2), creación válida (201), ownership (200 propio / 404 ajeno), producto inexistente/inactivo (404×2), `quantity` 0/negativa/vacío (400×3), precio manipulado ignorado, `UnitPrice` desde `Product.Price` real, dos productos con `Total` correcto, duplicados consolidados, precio histórico tras cambiar `Product.Price`, propietario = usuario del JWT.

**Nota sobre `Subtotal` en los tests automatizados**: el proveedor InMemory de EF Core no reproduce columnas `GENERATED ALWAYS AS` (es una característica exclusivamente relacional) — bajo InMemory, `OrderItem.Subtotal` se queda en `0`. Los tests automatizados por eso verifican `UnitPrice` y `Total` (ambos calculados por nuestro propio código, no por la columna generada), y la corrección específica de `Subtotal` se prueba **manualmente contra PostgreSQL real** (ver sección anterior) — exactamente la separación que se pidió: comportamiento vía InMemory, SQL/PostgreSQL vía verificación manual.

## Technical decisions

- **`Total` se calcula en C# a partir de los mismos precios reales ya leídos de `Product.Price`, no releyendo la suma de `Subtotal` tras persistir.** Se evaluó la alternativa (derivar `Total` de `SUM(OrderItems.Subtotal)` después de guardar) pero se descartó: habría requerido dos llamadas a `SaveChangesAsync` más una transacción explícita solo para evitar una inconsistencia que aquí no puede ocurrir (`Subtotal` es una función pura de `Quantity × UnitPrice`, ambos ya validados), y además el proveedor InMemory de los tests de integración no computa columnas generadas — `Total` habría quedado en `0` en toda la suite. La fuente de verdad del precio sigue siendo exclusivamente PostgreSQL; solo se decidió sumar una vez en memoria en lugar de dos veces.
- **Una sola `SaveChangesAsync`, sin transacción explícita**: consistente con Stage 2-4, una única operación de guardado ya es atómica por sí misma.
- **`ClaimsPrincipalExtensions.GetUserId()`**: se extrajo la lógica de leer el claim `sub` (antes duplicada solo en `AuthController.Me()`) a un método de extensión reutilizado también por `OrdersController`, evitando la duplicación que hubiera aparecido al agregar un segundo consumidor del mismo claim.
- **Sin repositorio genérico, sin UnitOfWork, sin CQRS/MediatR**: mismo nivel de abstracción que `AuthService`/`ProductService` — `OrdersController → IOrderService → AppDbContext`.
