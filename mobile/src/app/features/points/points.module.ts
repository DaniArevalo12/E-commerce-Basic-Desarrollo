import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';

import { PointsPage } from './points.page';
import { PointsPageRoutingModule } from './points-routing.module';

/**
 * Placeholder: el modulo de dominio puro (points-rules.config.ts,
 * points-calculator.ts, ver Fase H del Blueprint) llega en su propia etapa, sin
 * dependencias de Angular en la logica de calculo.
 */
@NgModule({
  imports: [CommonModule, FormsModule, IonicModule, PointsPageRoutingModule],
  declarations: [PointsPage],
})
export class PointsPageModule {}
