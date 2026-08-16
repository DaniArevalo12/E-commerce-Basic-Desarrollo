# Products API

## Endpoint

| Método | Ruta | Autenticación |
|---|---|---|
| `GET` | `/api/products` | **Ninguna — público** |

El catálogo debe poder navegarse sin sesión iniciada (ver `docs/` del blueprint original: solo el carrito exige login, no el catálogo). El endpoint **no** tiene `[Authorize]`, y desde esta etapa Swagger lo refleja con precisión (ver "Technical decisions").

## Request

Sin parámetros, sin body, sin query string.

## Response

`200 OK` siempre — un catálogo vacío es un resultado válido, nunca `404`.

```json
[
  {
    "id": "8f14e1a0-0000-4000-8000-000000000001",
    "name": "Audifonos Inalambricos Aria",
    "description": "Audifonos over-ear con cancelacion de ruido activa y 30 horas de bateria.",
    "price": 189900.00,
    "imageUrl": "https://placehold.co/600x600/1E5F74/FFFFFF?text=Aria",
    "isActive": true
  }
]
```

`ProductResponse` nunca expone `Stock` ni `CreatedAtUtc` (existen en la entidad `Product` pero no aportan nada a la pantalla de catálogo — no hay razón para exponerlos).

## Códigos HTTP

| Código | Cuándo |
|---|---|
| `200` | Siempre — con `[]` si no hay productos activos |

No hay `404`: la ausencia de productos es un estado válido del catálogo, no un error.

## Ejemplo verificado contra PostgreSQL real

```bash
curl http://localhost:5080/api/products
```

Devuelve los 3 productos del seed de Stage 2 (Aria, Nordic, Pulse X), con `price` como número decimal exacto (`189900.00`, no `189900.0000001` ni truncado).

## Decisiones técnicas

- **Orden del catálogo — simplificado respecto a la sugerencia inicial.** Se pidió `IsActive DESC, CreatedAtUtc DESC`, pero como la consulta ya filtra `Where(p => p.IsActive)`, ordenar también por `IsActive` no tiene ningún efecto (todas las filas valen `true`). Se implementó únicamente `CreatedAtUtc DESC` (más reciente primero), que es la parte del criterio original que sí cambia el resultado. Documentado también como comentario en `ProductService.GetActiveProductsAsync`.
- **`AsNoTracking()` + proyección directa a DTO** (`Select` antes de materializar): la consulta nunca trae ni rastrea la entidad completa, solo las columnas que `ProductResponse` necesita. Sin `ToList()` antes de `Where`/`Select` — PostgreSQL filtra y proyecta, no EF Core en memoria.
- **Sin repositorio genérico, sin `UnitOfWork`, sin CQRS/MediatR.** `ProductService` habla directamente con `AppDbContext`, igual que `AuthService` en Stage 3 — es el mismo nivel de abstracción ya establecido, no una excepción.
- **Swagger corregido para reflejar con precisión qué es público.** Se encontró que la configuración de Stage 3 aplicaba el candado Bearer *globalmente* a todos los endpoints (vía `AddSecurityRequirement` a nivel de documento), lo cual habría mostrado `/api/products` como si necesitara token pese a no tenerlo. Se reemplazó por `AuthorizeCheckOperationFilter`, que solo marca como protegida una operación si el endpoint realmente tiene `[Authorize]` — ahora Swagger UI muestra el candado únicamente en `/api/auth/me`, no en `/api/products` ni en `/api/auth/register`/`login`. Este cambio es puramente de documentación/UI: la autorización real ya funcionaba correctamente en ambos casos (verificado en Stage 3 y en esta etapa).
- **Sin caching, sin paginación, sin búsqueda avanzada.** El catálogo tiene 3 productos fijos para esta prueba — introducir Redis/ElasticSearch/paginación sería la sobreingeniería que el encargo pide evitar explícitamente.
