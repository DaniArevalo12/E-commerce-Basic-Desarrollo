import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';

import { AuthPage } from './auth.page';
import { AuthPageRoutingModule } from './auth-routing.module';

/**
 * Placeholder de esta etapa. Login/Registro/JWT storage llegan en la etapa de
 * autenticacion frontend (no en Stage 6) - ver docs/frontend-architecture.md.
 */
@NgModule({
  imports: [CommonModule, FormsModule, IonicModule, AuthPageRoutingModule],
  declarations: [AuthPage],
})
export class AuthPageModule {}
