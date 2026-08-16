# Frontend points module — Stage 10 (Fase H del blueprint)

Simulador de puntos como módulo de dominio puro + pantalla `/points` real, reemplazando el placeholder de Stage 6.

## Separación de responsabilidades

```
points-rules.config.ts   (solo datos, cero lógica)
        ↓
points-calculator.ts     (función pura, cero Angular/Ionic/HttpClient/Storage)
        ↓
PointsPage                (presentación + estado de UI, llama a calculatePoints())
```

Ubicación real: `mobile/src/app/features/points/domain/`. `points-calculator.ts` no importa nada de `@angular/*` ni `@ionic/*` — se prueban sus 33 tests sin `TestBed`, sin `ComponentFixture`, sin ningún mock.

## Revisión de documentación — contradicción encontrada y corregida

`docs/database.md` (Stage 2) ya documentaba la decisión DEC-01, pero apuntaba a una ruta **`mobile/src/app/features/performance/domain/...`** — el nombre de carpeta original del blueprint inicial. Desde Stage 6 en adelante, cada etapa de frontend usó explícitamente el nombre **`features/points/`** (no `performance`), y así quedó construido el proyecto real. Esa era una contradicción real entre la documentación y el código: se corrigió la ruta en `docs/database.md` para que apunte a la ubicación verdadera (`features/points/domain/`), sin ocultar que el nombre cambió — se dejó una nota explícita de la corrección ahí mismo.

## DEC-01 — cómo se resolvió (fuente de verdad: `docs/database.md`, confirmada por el candidato)

| | |
|---|---|
| **Texto literal del PDF** | *"-999 productos vendidos = 100 puntos"* |
| **Problema** | Otorgaría el mismo puntaje (100) al peor desempeño posible que a vender entre 2.000–3.999 unidades — contradice el patrón de la escala en pesos (tramo más bajo = 0) |
| **Interpretación elegida** | **0 a 999 unidades → 0 puntos** |
| **Por qué** | Consistente con el patrón ya establecido en la escala de pesos; decisión ya confirmada por el candidato al aprobar Stage 2, no se vuelve a decidir aquí |
| **Cómo queda representada** | `UNITS_TIERS` en `points-rules.config.ts`: `{ min: 0, points: 0 }`, con un comentario en la línea exacta señalando que el PDF dice literalmente "100" — cambiarlo es editar un solo número, no el algoritmo |

Verificado con un test dedicado que falla si alguna vez se revierte accidentalmente: `999 unidades -> 0 puntos (DEC-01 aplicado)`.

## AMB-01 — traslape de tramos de unidades, cómo se resolvió

El PDF dice literalmente *"3.999 a 2.000 = 100 puntos"* **y** *"2.999 a 1.000 = 50 puntos"* — el rango 2.000–2.999 queda cubierto por ambos a la vez. Se resuelve modelando cada tramo **solo por su mínimo** (sin máximo en la lógica), evaluados de mayor a menor: el primer tramo cuyo mínimo se alcanza gana (`matchTier()` en `points-calculator.ts`). Con esta regla, todo el rango 2.000–3.999 resuelve siempre a **100 puntos**, nunca a 50 — determinista, sin inventar un número que no está en el documento. Verificado explícitamente en 2.000, 2.500 y 2.999 (tres puntos distintos de la zona de traslape, no solo un extremo), y con un test que corre el cálculo 20 veces sobre el mismo valor para confirmar que nunca alterna entre 50 y 100.

## AMB-04 — sin techo por encima del 100%/cuota completa

El PDF no aclara qué pasa por encima de la cuota. Se adoptó que el tramo más alto de cada escala no tiene techo (sobre-cumplir nunca da *menos* puntos que cumplir justo al límite) — verificado con 200% de cumplimiento en pesos y 100.000 unidades vendidas, ambos casos devuelven el máximo del tramo superior (100 y 150 puntos respectivamente).

## Reglas efectivamente implementadas

**Cuota en pesos** (`REVENUE_PERCENT_TIERS`, cuota total `$11.000.000`, evaluada como % de cumplimiento):

| Cumplimiento | Puntos |
|---|---|
| ≥ 80% | 100 |
| 50% – 79,99...% | 70 |
| 30% – 49,99...% | 40 |
| 10% – 29,99...% | 20 |
| < 10% | 0 |

**Cuota por unidades** (`UNITS_TIERS`, cuota total `6.000` unidades, evaluada como cantidad absoluta):

| Unidades vendidas | Puntos |
|---|---|
| ≥ 4.000 | 150 |
| 2.000 – 3.999 | 100 |
| 1.000 – 1.999 | 50 |
| 0 – 999 | 0 *(DEC-01 — el PDF literal dice "100")* |

**Total**: `totalPoints = revenuePoints + unitsPoints`. **Valor equivalente**: `totalValueCOP = totalPoints × 1.500` ("un punto equivale a $1.500", según el PDF).

## Pantalla `/points`

Formulario reactivo (mismo patrón que Login/Register/Cart): cuota ejecutada en pesos + unidades vendidas, validados como requeridos y no-negativos (`Validators.min(0)`). Botón "Calcular puntos" deshabilitado mientras el formulario es inválido; al enviar, llama **exclusivamente** a `calculatePoints()` — el componente no reimplementa ni copia ninguna regla. Desglose: % y puntos por pesos, % y puntos por unidades, total de puntos, valor equivalente en COP (`copCurrency`, reutilizado de Stage 8/9 vía `SharedModule`). Estado inicial claro ("Aún no has calculado tus puntos"), botón "Reiniciar" tras el primer cálculo.

## Sin backend

Este ejercicio es explícitamente un simulador/cálculo local en el blueprint (Fase H) — no se creó ningún endpoint, tabla ni dependencia de backend para esta etapa. `calculatePoints()` corre enteramente en el dispositivo, sin red.

## Tests

**39 tests nuevos** (85 en total): `points-calculator.spec.ts` (33 — límites exactos de ambas escalas, límites ±1, cero, negativos, decimales, la zona de traslape de AMB-01 probada en 3 puntos distintos, cantidades grandes sin techo, combinación total, determinismo, no-mutación del input), `points.page.spec.ts` (6 — render inicial, cálculo con inputs válidos delegando en el dominio puro, formulario inválido no calcula, validación de negativos, DEC-01 verificado también desde la página, reset).

## Regresión

- **Backend: 40/40 tests en verde** (sin cambios de código backend en esta etapa).
- **Frontend: 85/85 tests en verde** (46 previos + 39 nuevos).
- `tsc --noEmit`: limpio. `ng build --configuration production`: 0 errores, 0 warnings.
- `ionic serve`: `/points` responde 200; bundle inspeccionado confirma `REVENUE_QUOTA_COP`, `UNITS_QUOTA_UNITS`, `POINT_VALUE_COP`, `matchTier` y el umbral `4000` compilados (código real, no placeholder).

## Problema real encontrado durante esta etapa (no heredado de Stages 1-9, propio de esta implementación)

Al escribir `points.page.spec.ts` con `ReactiveFormsModule` + `ion-input[formControlName]` bajo `CUSTOM_ELEMENTS_SCHEMA`, Angular lanzó `_throwMissingValueAccessorError`: `CUSTOM_ELEMENTS_SCHEMA` le dice a Angular que trate `<ion-input>` como un elemento desconocido, pero `formControlName` de todas formas intenta enlazar un `ControlValueAccessor` — que solo existe si se importa `IonicModule` (no alcanza con el schema). Es la primera vez en el proyecto que se escribe un test de componente con formularios reactivos + inputs Ionic (Login/Register de Stage 7 no tienen tests de componente propios), así que no era una regresión de una etapa anterior. Corregido importando `IonicModule.forRoot()` en el `TestBed` del spec — cambio acotado a ese archivo de test.

## Files created/modified

```
mobile/src/app/features/points/
├── domain/points-rules.config.ts (nuevo)
├── domain/points-calculator.ts (nuevo)
├── domain/points-calculator.spec.ts (nuevo)
├── points.page.{ts,html,scss} (reescrito)
├── points.page.spec.ts (nuevo)
└── points.module.ts (modificado: ReactiveFormsModule + SharedModule)
docs/database.md (modificado: corregida la ruta obsoleta de DEC-01)
docs/frontend-points.md (nuevo)
```
