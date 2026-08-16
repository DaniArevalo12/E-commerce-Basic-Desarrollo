import { Component } from '@angular/core';
import { Observable } from 'rxjs';
import { Router } from '@angular/router';

import { AuthService } from '../../core/services/auth.service';
import { UserResponse } from '../../core/models/auth.model';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: false,
})
export class HomePage {
  readonly currentUser$: Observable<UserResponse | null> = this.authService.currentUser$;

  constructor(
    private readonly authService: AuthService,
    private readonly router: Router,
  ) {}

  async logout(): Promise<void> {
    await this.authService.logout();
    void this.router.navigateByUrl('/auth/login');
  }
}
