/**
 * Reglas del ejercicio de puntos, tal como se definieron en el blueprint (Fase H)
 * a partir de "Prueba Desarrollador Full Stack 1.pdf". Este archivo es SOLO datos
 * -ninguna funcion vive aqui- para que las reglas puedan cambiar sin tocar el
 * algoritmo en points-calculator.ts.
 *
 * ============================================================================
 * DEC-01 (fuente de verdad: docs/database.md, seccion "Decision documentada:
 * DEC-01", confirmada por el candidato en el mismo mensaje que aprobo Stage 2)
 * ============================================================================
 *
 * El PDF original dice LITERALMENTE, en la escala de puntos por unidades:
 *
 *   "-999 productos vendidos = 100 puntos"
 *
 * Eso otorgaria el mismo puntaje (100) al peor desempeno posible (vender menos
 * de 999 unidades) que a vender entre 2.000 y 3.999 unidades -inconsistente con
 * el patron de la escala en pesos, donde el tramo mas bajo si otorga 0 puntos.
 * Es, con altisima probabilidad, un error de tipeo en el documento fuente.
 *
 * DECISION APLICADA (DEC-01, ya confirmada, no se vuelve a decidir aqui):
 *   0 a 999 unidades -> 0 puntos.
 *
 * La discrepancia NO se oculta: queda comentada exactamente donde vive el valor
 * (mas abajo, en UNITS_TIERS), y el propio valor es un solo numero en un arreglo
 * de configuracion -revertir a "100" para respetar el PDF de forma literal es
 * editar una linea, no tocar el algoritmo.
 *
 * ============================================================================
 * AMB-01 (traslape de tramos de unidades) - resuelto en el blueprint
 * ============================================================================
 *
 * El PDF tambien dice literalmente:
 *   "3.999 productos a 2.000 productos vendidos = 100 puntos"
 *   "2.999 productos a 1.000 productos vendidos = 50 puntos"
 *
 * El rango 2.000-2.999 queda cubierto por AMBOS tramos a la vez -matematicamente
 * inconsistente. Se resuelve modelando cada tramo SOLO por su minimo (sin
 * maximo en la logica), evaluados de mayor a menor: el primer tramo cuyo minimo
 * se alcanza gana. Es el mismo patron que ya usa, sin ambiguedad, la escala en
 * pesos ("no revenue tier" tiene "hasta"). Con esta regla, 2.000-3.999 unidades
 * caen siempre en el tramo de 100 puntos (min: 2000), nunca en el de 50 -el
 * traslape queda resuelto de forma deterministica, no evitado con un numero
 * inventado que no esta en el documento.
 */

export interface PointTier {
  /** Umbral minimo (inclusive) para que este tramo aplique. Sin maximo explicito: ver AMB-01. */
  min: number;
  points: number;
}

/** Cuota total trimestral en pesos colombianos (COP). */
export const REVENUE_QUOTA_COP = 11_000_000;

/** Cuota total trimestral en unidades de producto. */
export const UNITS_QUOTA_UNITS = 6_000;

/** Valor en COP de cada punto ganado. */
export const POINT_VALUE_COP = 1_500;

/**
 * Cuota de venta trimestral en pesos, evaluada como PORCENTAJE de cumplimiento
 * (revenueExecuted / REVENUE_QUOTA_COP * 100). Tramos contiguos y sin traslape
 * en el propio PDF -no requirieron ninguna decision adicional.
 *
 * AMB-04: el PDF no aclara que ocurre por encima de 100% de cumplimiento. Se
 * adopta que el tramo mas alto (min: 80) no tiene techo -sobre-cumplir la cuota
 * nunca deberia dar MENOS puntos que cumplirla justo al 100%.
 */
export const REVENUE_PERCENT_TIERS: PointTier[] = [
  { min: 80, points: 100 },
  { min: 50, points: 70 },
  { min: 30, points: 40 },
  { min: 10, points: 20 },
  { min: 0, points: 0 }, // AMB-03: "-10%" del PDF se interpreta como "< 10%", no como negativo literal.
];

/**
 * Cuota de volumen de ventas trimestral por UNIDADES ABSOLUTAS (no porcentaje):
 * el PDF define estos tramos con cantidades de producto, no con porcentajes de
 * la cuota de 6.000 -se respeta esa forma literal como fuente de la verdad.
 */
export const UNITS_TIERS: PointTier[] = [
  { min: 4000, points: 150 }, // "+6.000 a 4.000" (PDF): sin techo, ver AMB-04.
  { min: 2000, points: 100 }, // "3.999 a 2.000" (PDF). Ver AMB-01: resuelve el traslape con "2.999 a 1.000".
  { min: 1000, points: 50 }, // "2.999 a 1.000" (PDF). Con min-only, cubre exactamente 1.000-1.999.
  { min: 0, points: 0 }, // DEC-01 aplicado: el PDF dice "100" aqui ("-999 productos = 100 puntos"). Ver arriba.
];
