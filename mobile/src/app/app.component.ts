import { Component } from '@angular/core';

import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent {
  constructor(private readonly authService: AuthService) {
    // Se ejecuta una sola vez al arrancar la app. No bloquea el render inicial ni
    // redirige por si mismo -solo actualiza authStatus$; AuthGuard es quien espera
    // a que salga de 'unknown' antes de decidir (ver core/guards/auth.guard.ts).
    void this.authService.restoreSession();
  }
}
