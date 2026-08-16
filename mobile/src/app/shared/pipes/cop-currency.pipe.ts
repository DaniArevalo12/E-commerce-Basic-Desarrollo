import { Pipe, PipeTransform } from '@angular/core';

/**
 * Formato de pesos colombianos (ej. $189.900) usando Intl.NumberFormat
 * directamente, en vez del CurrencyPipe de Angular: CurrencyPipe requiere
 * registrar datos de locale ('es-CO') via registerLocaleData() en main.ts para
 * dar el formato correcto, un paso extra que Intl.NumberFormat no necesita (los
 * navegadores y el motor JS de Cordova ya traen los locales de ICU incluidos).
 * COP no usa centavos en la practica -maximumFractionDigits: 0.
 */
@Pipe({
  name: 'copCurrency',
  standalone: false,
})
export class CopCurrencyPipe implements PipeTransform {
  private readonly formatter = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  });

  transform(value: number | null | undefined): string {
    if (value === null || value === undefined) {
      return '';
    }
    return this.formatter.format(value);
  }
}
