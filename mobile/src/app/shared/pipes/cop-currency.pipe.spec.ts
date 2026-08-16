import { CopCurrencyPipe } from './cop-currency.pipe';

describe('CopCurrencyPipe', () => {
  const pipe = new CopCurrencyPipe();

  it('formatea un precio como pesos colombianos sin decimales', () => {
    const result = pipe.transform(189900);

    expect(result).toContain('189.900');
    expect(result).toMatch(/\$/); // simbolo de moneda presente
  });

  it('devuelve una cadena vacia para null/undefined en vez de lanzar error', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
  });

  it('formatea cero correctamente', () => {
    expect(pipe.transform(0)).toContain('0');
  });
});
