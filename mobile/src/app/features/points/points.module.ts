import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';

import { PointsPage } from './points.page';
import { PointsPageRoutingModule } from './points-routing.module';
import { SharedModule } from '../../shared/shared.module';

@NgModule({
  imports: [CommonModule, ReactiveFormsModule, IonicModule, SharedModule, PointsPageRoutingModule],
  declarations: [PointsPage],
})
export class PointsPageModule {}
