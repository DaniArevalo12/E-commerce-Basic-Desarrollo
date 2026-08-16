import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';

import { OrdersPage } from './orders.page';
import { OrdersPageRoutingModule } from './orders-routing.module';
import { SharedModule } from '../../shared/shared.module';

@NgModule({
  imports: [CommonModule, IonicModule, SharedModule, OrdersPageRoutingModule],
  declarations: [OrdersPage],
})
export class OrdersPageModule {}
