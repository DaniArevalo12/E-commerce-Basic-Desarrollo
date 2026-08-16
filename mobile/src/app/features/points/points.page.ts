import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

import { calculatePoints } from './domain/points-calculator';
import { PointsCalculationResult } from './domain/points-calculator';

/**
 * Solo presentacion y estado de UI. Toda la logica de calculo vive en
 * domain/points-calculator.ts (funcion pura) - este componente unicamente la
 * invoca y pinta el resultado, nunca reimplementa ni copia las reglas.
 */
@Component({
  selector: 'app-points',
  templateUrl: 'points.page.html',
  styleUrls: ['points.page.scss'],
  standalone: false,
})
export class PointsPage {
  readonly form: FormGroup = this.fb.group({
    revenueExecuted: [null, [Validators.required, Validators.min(0)]],
    unitsSold: [null, [Validators.required, Validators.min(0)]],
  });

  /** null = estado inicial, todavia no se calculo nada. */
  result: PointsCalculationResult | null = null;

  constructor(private readonly fb: FormBuilder) {}

  get revenueExecuted() {
    return this.form.get('revenueExecuted')!;
  }

  get unitsSold() {
    return this.form.get('unitsSold')!;
  }

  calculate(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.result = calculatePoints(this.form.getRawValue());
  }

  reset(): void {
    this.form.reset();
    this.result = null;
  }
}
