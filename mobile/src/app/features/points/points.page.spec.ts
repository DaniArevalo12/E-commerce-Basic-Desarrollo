import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';

import { PointsPage } from './points.page';
import { CopCurrencyPipe } from '../../shared/pipes/cop-currency.pipe';
import { calculatePoints } from './domain/points-calculator';

describe('PointsPage', () => {
  let fixture: ComponentFixture<PointsPage>;
  let component: PointsPage;

  beforeEach(() => {
    // IonicModule (no solo CUSTOM_ELEMENTS_SCHEMA) es necesario aqui: ion-input
    // con formControlName requiere el ControlValueAccessor que registra
    // IonicModule para que Angular Reactive Forms pueda enlazarlo.
    TestBed.configureTestingModule({
      imports: [ReactiveFormsModule, IonicModule.forRoot()],
      declarations: [PointsPage, CopCurrencyPipe],
    });

    fixture = TestBed.createComponent(PointsPage);
    component = fixture.componentInstance;
  });

  it('render inicial: sin resultado y formulario invalido (campos vacios)', () => {
    fixture.detectChanges();

    expect(component.result).toBeNull();
    expect(component.form.invalid).toBeTrue();
  });

  it('calcular con inputs validos delega en calculatePoints() del dominio puro y expone el resultado', () => {
    fixture.detectChanges();

    component.form.setValue({ revenueExecuted: 6_000_000, unitsSold: 2500 });
    component.calculate();

    const expected = calculatePoints({ revenueExecuted: 6_000_000, unitsSold: 2500 });
    expect(component.result).toEqual(expected);
  });

  it('calcular NO hace nada si el formulario es invalido (campos vacios) y marca los campos como touched', () => {
    fixture.detectChanges();

    component.calculate();

    expect(component.result).toBeNull();
    expect(component.revenueExecuted.touched).toBeTrue();
    expect(component.unitsSold.touched).toBeTrue();
  });

  it('valores negativos disparan el error de validacion "min" y no permiten calcular', () => {
    fixture.detectChanges();

    component.form.setValue({ revenueExecuted: -1000, unitsSold: 500 });

    expect(component.revenueExecuted.hasError('min')).toBeTrue();
    expect(component.form.invalid).toBeTrue();

    component.calculate();
    expect(component.result).toBeNull();
  });

  it('el desglose expuesto coincide exactamente con la regla implementada (verifica DEC-01 tambien desde la pagina)', () => {
    fixture.detectChanges();

    // 999 unidades: DEC-01 aplicado -> 0 puntos por unidades (el PDF literal dice "100").
    component.form.setValue({ revenueExecuted: 0, unitsSold: 999 });
    component.calculate();

    expect(component.result?.unitsPoints).toBe(0);
    expect(component.result?.revenuePoints).toBe(0);
    expect(component.result?.totalPoints).toBe(0);
  });

  it('reset() limpia el formulario y el resultado, volviendo al estado inicial', () => {
    fixture.detectChanges();

    component.form.setValue({ revenueExecuted: 6_000_000, unitsSold: 2500 });
    component.calculate();
    expect(component.result).not.toBeNull();

    component.reset();

    expect(component.result).toBeNull();
    expect(component.form.get('revenueExecuted')?.value).toBeNull();
    expect(component.form.get('unitsSold')?.value).toBeNull();
  });
});
