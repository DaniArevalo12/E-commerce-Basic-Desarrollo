import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';

import { ProductsPage } from './products.page';
import { ProductsPageRoutingModule } from './products-routing.module';
import { CopCurrencyPipe } from '../../shared/pipes/cop-currency.pipe';

@NgModule({
  imports: [CommonModule, IonicModule, ProductsPageRoutingModule],
  declarations: [ProductsPage, CopCurrencyPipe],
})
export class ProductsPageModule {}
