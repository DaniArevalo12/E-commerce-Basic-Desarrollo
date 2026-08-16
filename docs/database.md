# Base de datos — modelo, migraciones y decisiones

## Stack

PostgreSQL 16 · EF Core 6.0.29 · Npgsql.EntityFrameworkCore.PostgreSQL 6.0.29 · .NET 6.

Todas las dependencias de EF Core (`Microsoft.EntityFrameworkCore`, `.Design`, la herramienta `dotnet-ef`, y `Microsoft.EntityFrameworkCore.InMemory` en tests) están fijadas exactamente en **6.0.29**, no en el último parche de Microsoft (6.0.36), porque `Npgsql.EntityFrameworkCore.PostgreSQL` nunca publicó un parche 6.0.36 en la serie 6.x — su tope es 6.0.29. Alinear todo en 6.0.29 evita conflictos de ensamblados (`Microsoft.EntityFrameworkCore.Relational`) entre paquetes.

## Workflow de migraciones (explícito, no automático)

A propósito, **no** se llama `Database.Migrate()` en `Program.cs`. El esquema de la base de datos se aplica siempre mediante un paso deliberado y reproducible:

```bash
# 1. Levantar solo PostgreSQL
docker compose up -d db

# 2. Aplicar migraciones (desde backend/GrupoMerpes.Api)
cd backend/GrupoMerpes.Api
dotnet tool run dotnet-ef database update
```

Para crear una nueva migración en el futuro:

```bash
cd backend/GrupoMerpes.Api
dotnet tool run dotnet-ef migrations add NombreDeLaMigracion --output-dir Migrations
```

`dotnet-ef` está instalado como **herramienta local** (`backend/.config/dotnet-tools.json`, versión 6.0.29) — no depende de una instalación global, que en este equipo resuelve por defecto al SDK 10.x instalado y no sería compatible con paquetes EF Core 6.x.

## Modelo de datos

| Tabla | Descripción |
|---|---|
| `Users` | Usuarios de la app (clase C# `AppUser`, no `User`, para evitar colisión con `Microsoft.AspNetCore.Identity.User` y con la palabra reservada SQL) |
| `Products` | Catálogo. `IsActive` permite retirar un producto sin borrarlo |
| `Orders` | Pedidos. `Status` (`Pending`/`Confirmed`/`Cancelled`) guardado como texto legible, no como entero |
| `OrderItems` | Líneas de pedido. `UnitPrice` es un snapshot del precio al momento de la compra |

### Por qué el dinero es `numeric(12,2)`, nunca `float`/`double`

`float`/`double` usan representación binaria de punto flotante: no pueden representar exactamente la mayoría de valores decimales (ej. 0.1 + 0.2 ≠ 0.3 en binario), lo que en dinero se traduce en centavos que aparecen o desaparecen tras sumas repetidas. `decimal` en C# y `numeric` en PostgreSQL usan representación decimal exacta. Se usó `HasPrecision(12,2)` en Fluent API en vez de dejar la precisión implícita, para que el tipo de columna generado sea siempre `numeric(12,2)` de forma explícita y visible en la migración.

### `OrderItems.Subtotal` es una columna calculada por PostgreSQL

```sql
"Subtotal" numeric(12,2) GENERATED ALWAYS AS ("Quantity" * "UnitPrice") STORED
```

Configurado vía `HasComputedColumnSql(...)`. La corrección de `Subtotal = Quantity × UnitPrice` no depende de que el backend, el frontend, o cualquier cliente futuro recuerden calcularla bien — la garantiza la base de datos. Verificado manualmente: `3 × 349900.00 = 1049700.00` ✅ (ver Stage 2 Result).

### Comportamiento de borrado (`DeleteBehavior`)

| Relación | Comportamiento | Motivo |
|---|---|---|
| `Order → AppUser` | `Restrict` | No se permite borrar un usuario con pedidos existentes — se preserva el historial de compras |
| `OrderItem → Order` | `Cascade` | Una línea de pedido no tiene sentido sin su pedido |
| `OrderItem → Product` | `Restrict` | No se permite borrar un producto ya vendido — el catálogo se "apaga" con `IsActive = false`, nunca se borra físicamente un producto referenciado |

Ambos `Restrict` se verificaron manualmente contra PostgreSQL real (ver Stage 2 Result: ambos intentos de `DELETE` fallaron con el error de foreign key esperado).

## Decisión documentada: DEC-01 (regla de puntos, no de base de datos)

Nota aclaratoria sin relación con el esquema de esta etapa, pero registrada aquí porque el candidato pidió explícitamente que quedara documentada de forma visible: el PDF original de la prueba dice literalmente *"-999 productos vendidos = 100 puntos"* en la escala de puntos por unidades. Se adoptó **0 puntos** como interpretación técnica (consistente con el patrón de la escala en pesos, donde el tramo más bajo sí otorga 0). La regla vive en `mobile/src/app/features/points/domain/points-rules.config.ts` (implementada en Stage 10 — ver `docs/frontend-points.md`) como un valor de configuración explícitamente comentado — cambiar a "100" para respetar el PDF literal es una edición de una línea, no un cambio de código.

> **Corrección (Stage 10):** esta nota originalmente decía `features/performance/...`, siguiendo el nombre de carpeta que usaba el blueprint inicial. El nombre real adoptado desde Stage 6 en adelante es `features/points/` (así lo pidió explícitamente cada etapa de frontend). Se corrigió la ruta aquí para que coincida con el código real — ver `docs/frontend-points.md` para el detalle completo de la implementación.

## Connection strings — nunca hardcodeadas

- `appsettings.json` (base, versionado): `ConnectionStrings:DefaultConnection` vacío — solo declara la estructura.
- `appsettings.Development.json` (versionado): valores de desarrollo local — **idénticos a los placeholders de `.env.example`**, no son secretos reales, existen únicamente para que `dotnet ef` funcione contra `docker compose up -d db` sin pasos adicionales.
- Docker Compose / cualquier entorno real: sobrescribe siempre vía la variable de entorno `ConnectionStrings__DefaultConnection` (doble guion bajo = convención de binding jerárquico de ASP.NET Core), leída desde `.env` (no versionado, ver `.env.example`).

## Seed data

Los 3 productos del catálogo se insertan vía `HasData` en la migración `InitialCreate` (no en `Program.cs` ni en cada arranque), con IDs y fecha de creación **fijos** (no `Guid.NewGuid()` / `DateTime.UtcNow`). Esto es obligatorio para que `HasData` pueda calcular el diff de la migración en tiempo de diseño, y como efecto colateral hace el seed determinista: aplicar la migración una sola vez crea exactamente 3 productos, sin duplicados en arranques posteriores.

No se crean usuarios demo en esta etapa — pertenece al Stage de autenticación, donde el hashing de contraseñas se implementa correctamente.
