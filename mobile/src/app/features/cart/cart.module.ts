import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';

import { CartPage } from './cart.page';
import { CartPageRoutingModule } from './cart-routing.module';

/**
 * Placeholder: el AuthGuard real (que esta ruta necesitara segun el Blueprint -
 * ver docs/orders-api.md sobre ownership) llega junto con el login funcional.
 */
@NgModule({
  imports: [CommonModule, FormsModule, IonicModule, CartPageRoutingModule],
  declarations: [CartPage],
})
export class CartPageModule {}
