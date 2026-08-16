/**
 * Modulo de dominio PURO: cero imports de Angular/Ionic/HttpClient/Storage. Solo
 * TypeScript y los datos de points-rules.config.ts. Se puede probar con
 * "new PointsCalculator()"-style unit tests sin TestBed ni ningun mock.
 *
 * PointsPage (la UI) solo debe llamar a calculatePoints() y pintar el
 * resultado -nunca reimplementar ni copiar esta logica.
 */

import {
  PointTier,
  POINT_VALUE_COP,
  REVENUE_PERCENT_TIERS,
  REVENUE_QUOTA_COP,
  UNITS_QUOTA_UNITS,
  UNITS_TIERS,
} from './points-rules.config';

export interface PointsCalculationInput {
  /** Cuota trimestral en pesos que el usuario dice haber ejecutado. */
  revenueExecuted: number;
  /** Unidades de producto vendidas en el trimestre. */
  unitsSold: number;
}

export interface PointsCalculationResult {
  revenueExecuted: number;
  revenuePercent: number;
  revenuePoints: number;

  unitsSold: number;
  unitsPercent: number;
  unitsPoints: number;

  /** Suma de revenuePoints + unitsPoints -lo que el PDF pide como "cuantos puntos gana por ventas en pesos y por productos". */
  totalPoints: number;
  /** totalPoints * POINT_VALUE_COP ("un punto equivale a $1.500", segun el PDF). */
  totalValueCOP: number;
}

/**
 * Evalua una lista de tramos ordenandolos de mayor a menor "min" y devolviendo
 * los puntos del PRIMER tramo cuyo minimo se alcanza. Esto es lo que resuelve
 * AMB-01 (traslape de tramos): al mirar solo el minimo, dos tramos que en el
 * PDF se "pisan" dejan de ser ambiguos -siempre gana el de minimo mas alto que
 * el valor todavia satisface. Determinista: para un mismo valor, siempre
 * devuelve el mismo resultado, sin importar el orden de entrada del arreglo
 * (se reordena internamente).
 */
function matchTier(tiers: PointTier[], value: number): number {
  const sortedDescending = [...tiers].sort((a, b) => b.min - a.min);
  const match = sortedDescending.find((tier) => value >= tier.min);
  return match ? match.points : 0;
}

export function calculatePoints(input: PointsCalculationInput): PointsCalculationResult {
  // Ni el valor de compra ni las unidades vendidas pueden ser negativos en este
  // dominio (no se puede "ejecutar" una cuota negativa ni vender unidades
  // negativas) -no es una regla de negocio del PDF, es un saneamiento de input
  // para que la funcion sea total (siempre devuelve un resultado valido y
  // deterministico) en vez de propagar NaN/tramos sin coincidencia.
  const revenueExecuted = Math.max(0, input.revenueExecuted);
  const unitsSold = Math.max(0, input.unitsSold);

  const revenuePercent = (revenueExecuted / REVENUE_QUOTA_COP) * 100;
  const unitsPercent = (unitsSold / UNITS_QUOTA_UNITS) * 100;

  const revenuePoints = matchTier(REVENUE_PERCENT_TIERS, revenuePercent);
  // Los tramos de unidades se evaluan con la cantidad ABSOLUTA vendida, no con
  // unitsPercent: el PDF define estos umbrales como cantidades de producto
  // (4.000, 2.000, 1.000), no como porcentajes de la cuota de 6.000.
  const unitsPoints = matchTier(UNITS_TIERS, unitsSold);

  const totalPoints = revenuePoints + unitsPoints;

  return {
    revenueExecuted,
    revenuePercent,
    revenuePoints,
    unitsSold,
    unitsPercent,
    unitsPoints,
    totalPoints,
    totalValueCOP: totalPoints * POINT_VALUE_COP,
  };
}
