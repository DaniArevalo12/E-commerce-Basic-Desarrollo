import { calculatePoints } from './points-calculator';
import { POINT_VALUE_COP, REVENUE_QUOTA_COP, UNITS_QUOTA_UNITS } from './points-rules.config';

describe('calculatePoints (dominio puro, Fase H del blueprint)', () => {
  describe('cuota en pesos - limites exactos (cuota total $11.000.000)', () => {
    // Los limites se prueban con dinero real, no con porcentajes redondeados a
    // mano, para que el test falle si alguna vez el redondeo interno cambia.
    const AT_10_PERCENT = 1_100_000;
    const AT_30_PERCENT = 3_300_000;
    const AT_50_PERCENT = 5_500_000;
    const AT_80_PERCENT = 8_800_000;
    const AT_100_PERCENT = 11_000_000;

    it('0% de cumplimiento -> 0 puntos', () => {
      expect(calculatePoints({ revenueExecuted: 0, unitsSold: 0 }).revenuePoints).toBe(0);
    });

    it('justo por debajo de 10% -> 0 puntos (limite -1)', () => {
      expect(calculatePoints({ revenueExecuted: AT_10_PERCENT - 1, unitsSold: 0 }).revenuePoints).toBe(0);
    });

    it('exactamente 10% -> 20 puntos', () => {
      expect(calculatePoints({ revenueExecuted: AT_10_PERCENT, unitsSold: 0 }).revenuePoints).toBe(20);
    });

    it('justo por debajo de 30% -> 20 puntos (limite -1)', () => {
      expect(calculatePoints({ revenueExecuted: AT_30_PERCENT - 1, unitsSold: 0 }).revenuePoints).toBe(20);
    });

    it('exactamente 30% -> 40 puntos', () => {
      expect(calculatePoints({ revenueExecuted: AT_30_PERCENT, unitsSold: 0 }).revenuePoints).toBe(40);
    });

    it('justo por debajo de 50% -> 40 puntos (limite -1)', () => {
      expect(calculatePoints({ revenueExecuted: AT_50_PERCENT - 1, unitsSold: 0 }).revenuePoints).toBe(40);
    });

    it('exactamente 50% -> 70 puntos', () => {
      expect(calculatePoints({ revenueExecuted: AT_50_PERCENT, unitsSold: 0 }).revenuePoints).toBe(70);
    });

    it('justo por debajo de 80% -> 70 puntos (limite -1)', () => {
      expect(calculatePoints({ revenueExecuted: AT_80_PERCENT - 1, unitsSold: 0 }).revenuePoints).toBe(70);
    });

    it('exactamente 80% -> 100 puntos', () => {
      expect(calculatePoints({ revenueExecuted: AT_80_PERCENT, unitsSold: 0 }).revenuePoints).toBe(100);
    });

    it('exactamente 100% -> 100 puntos', () => {
      expect(calculatePoints({ revenueExecuted: AT_100_PERCENT, unitsSold: 0 }).revenuePoints).toBe(100);
    });

    it('AMB-04: por encima de 100% (sobre-cumplimiento) sigue siendo 100 puntos, nunca menos', () => {
      expect(calculatePoints({ revenueExecuted: REVENUE_QUOTA_COP * 2, unitsSold: 0 }).revenuePoints).toBe(100);
    });

    it('valores negativos se tratan como 0 (no rompe ni deja de coincidir con un tramo)', () => {
      const result = calculatePoints({ revenueExecuted: -5_000_000, unitsSold: 0 });
      expect(result.revenueExecuted).toBe(0);
      expect(result.revenuePoints).toBe(0);
    });

    it('acepta valores decimales sin lanzar error y calcula el porcentaje correctamente', () => {
      const result = calculatePoints({ revenueExecuted: 5_500_000.5, unitsSold: 0 });
      expect(result.revenuePercent).toBeCloseTo(50.0000045, 5);
      expect(result.revenuePoints).toBe(70); // justo por encima de 50%
    });
  });

  describe('cuota por unidades - limites exactos (cuota total 6.000 unidades)', () => {
    it('0 unidades -> 0 puntos', () => {
      expect(calculatePoints({ revenueExecuted: 0, unitsSold: 0 }).unitsPoints).toBe(0);
    });

    it('unidades negativas se tratan como 0 (no rompe ni deja de coincidir con un tramo)', () => {
      const result = calculatePoints({ revenueExecuted: 0, unitsSold: -100 });
      expect(result.unitsSold).toBe(0);
      expect(result.unitsPoints).toBe(0);
    });

    it('999 unidades -> 0 puntos (DEC-01 aplicado: el PDF literal dice "100" aqui, decision del proyecto es 0)', () => {
      expect(calculatePoints({ revenueExecuted: 0, unitsSold: 999 }).unitsPoints).toBe(0);
    });

    it('exactamente 1.000 unidades -> 50 puntos (limite +1 respecto al caso anterior)', () => {
      expect(calculatePoints({ revenueExecuted: 0, unitsSold: 1000 }).unitsPoints).toBe(50);
    });

    it('1.999 unidades -> 50 puntos (justo antes del siguiente tramo)', () => {
      expect(calculatePoints({ revenueExecuted: 0, unitsSold: 1999 }).unitsPoints).toBe(50);
    });

    it('exactamente 2.000 unidades -> 100 puntos', () => {
      expect(calculatePoints({ revenueExecuted: 0, unitsSold: 2000 }).unitsPoints).toBe(100);
    });

    it('AMB-01 - zona de traslape del PDF (2.000 a 3.999): siempre resuelve a 100 puntos, nunca a 50', () => {
      // El PDF dice literalmente "3.999 a 2.000 = 100" Y "2.999 a 1.000 = 50" para
      // este mismo rango. La resolucion (min-only, mayor a menor) hace que 100
      // puntos gane siempre aqui - se prueba en varios puntos del rango, no solo
      // en un extremo, para demostrar que la regla es realmente deterministica.
      expect(calculatePoints({ revenueExecuted: 0, unitsSold: 2000 }).unitsPoints).toBe(100);
      expect(calculatePoints({ revenueExecuted: 0, unitsSold: 2500 }).unitsPoints).toBe(100);
      expect(calculatePoints({ revenueExecuted: 0, unitsSold: 2999 }).unitsPoints).toBe(100);
    });

    it('3.999 unidades -> 100 puntos (justo antes del tramo mas alto)', () => {
      expect(calculatePoints({ revenueExecuted: 0, unitsSold: 3999 }).unitsPoints).toBe(100);
    });

    it('exactamente 4.000 unidades -> 150 puntos', () => {
      expect(calculatePoints({ revenueExecuted: 0, unitsSold: 4000 }).unitsPoints).toBe(150);
    });

    it('6.000 unidades (cuota completa) -> 150 puntos', () => {
      expect(calculatePoints({ revenueExecuted: 0, unitsSold: UNITS_QUOTA_UNITS }).unitsPoints).toBe(150);
    });

    it('cantidades grandes muy por encima de la cuota (100.000 unidades) -> 150 puntos, sin techo (AMB-04)', () => {
      expect(calculatePoints({ revenueExecuted: 0, unitsSold: 100_000 }).unitsPoints).toBe(150);
    });

    it('acepta unidades decimales sin lanzar error', () => {
      const result = calculatePoints({ revenueExecuted: 0, unitsSold: 1000.5 });
      expect(result.unitsPoints).toBe(50);
    });
  });

  describe('total combinado', () => {
    it('totalPoints es exactamente revenuePoints + unitsPoints', () => {
      const result = calculatePoints({ revenueExecuted: 8_800_000, unitsSold: 4000 }); // 80% -> 100, 4000 -> 150
      expect(result.revenuePoints).toBe(100);
      expect(result.unitsPoints).toBe(150);
      expect(result.totalPoints).toBe(250);
    });

    it('totalValueCOP es totalPoints * 1.500 ("un punto equivale a $1.500", segun el PDF)', () => {
      const result = calculatePoints({ revenueExecuted: 8_800_000, unitsSold: 4000 });
      expect(result.totalValueCOP).toBe(250 * POINT_VALUE_COP);
      expect(result.totalValueCOP).toBe(375_000);
    });

    it('ejemplo intermedio: 45% de cumplimiento en pesos + 3.500 unidades vendidas', () => {
      // 45% -> tramo 30-49% -> 40 puntos. 3.500 unidades -> tramo 2.000-3.999 -> 100 puntos.
      const result = calculatePoints({ revenueExecuted: REVENUE_QUOTA_COP * 0.45, unitsSold: 3500 });
      expect(result.revenuePoints).toBe(40);
      expect(result.unitsPoints).toBe(100);
      expect(result.totalPoints).toBe(140);
      expect(result.totalValueCOP).toBe(210_000);
    });

    it('el peor caso posible (0 y 0) da total 0 puntos y $0', () => {
      const result = calculatePoints({ revenueExecuted: 0, unitsSold: 0 });
      expect(result.totalPoints).toBe(0);
      expect(result.totalValueCOP).toBe(0);
    });

    it('el mejor caso (cumplimiento y unidades maximas) da 250 puntos', () => {
      const result = calculatePoints({ revenueExecuted: REVENUE_QUOTA_COP, unitsSold: UNITS_QUOTA_UNITS });
      expect(result.totalPoints).toBe(250);
    });
  });

  describe('determinismo', () => {
    it('el mismo input siempre produce exactamente el mismo resultado', () => {
      const input = { revenueExecuted: 6_000_000, unitsSold: 2500 };
      const first = calculatePoints(input);
      const second = calculatePoints(input);
      expect(first).toEqual(second);
    });

    it('llamadas repetidas en la zona de traslape (AMB-01) nunca alternan entre 50 y 100', () => {
      const results = Array.from({ length: 20 }, () => calculatePoints({ revenueExecuted: 0, unitsSold: 2500 }).unitsPoints);
      expect(new Set(results).size).toBe(1);
      expect(results[0]).toBe(100);
    });

    it('no muta el objeto de entrada', () => {
      const input = { revenueExecuted: -10, unitsSold: -10 };
      calculatePoints(input);
      expect(input).toEqual({ revenueExecuted: -10, unitsSold: -10 });
    });
  });
});
