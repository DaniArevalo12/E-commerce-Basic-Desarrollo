import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { OrdersPage } from './orders.page';

const routes: Routes = [
  {
    path: '',
    component: OrdersPage,
  },
  {
    // Confirmacion de compra tras el checkout (Stage 9) - ver
    // CartPage.checkout(), que navega aqui con el id del pedido recien creado.
    path: ':id',
    component: OrdersPage,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class OrdersPageRoutingModule {}
