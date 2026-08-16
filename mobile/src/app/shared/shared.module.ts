import { NgModule } from '@angular/core';

import { CopCurrencyPipe } from './pipes/cop-currency.pipe';

/**
 * Un pipe/componente/directiva solo puede declararse en UN NgModule. Ahora que
 * CopCurrencyPipe lo necesitan tanto ProductsPageModule (Stage 8) como
 * CartPageModule (Stage 9), se movio aqui y ambos lo importan via SharedModule
 * en vez de declararlo cada uno por su cuenta.
 */
@NgModule({
  declarations: [CopCurrencyPipe],
  exports: [CopCurrencyPipe],
})
export class SharedModule {}
