import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { ToastController } from '@ionic/angular';

import { AuthService } from '../../../../core/services/auth.service';
import { mapApiError } from '../../../../shared/utils/api-error.util';

type RegisterState = 'idle' | 'loading' | 'error';

// Debe coincidir con [MinLength(8)] de RegisterRequest en el backend (Stage 3) -
// validar en el frontend es una mejora de UX, no un reemplazo de la validacion
// real del servidor, que sigue aplicando siempre.
const MIN_PASSWORD_LENGTH = 8;

@Component({
  selector: 'app-register',
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss'],
  standalone: false,
})
export class RegisterPage {
  readonly form: FormGroup = this.fb.group({
    name: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(MIN_PASSWORD_LENGTH)]],
  });

  state: RegisterState = 'idle';
  errorMessage = '';
  showPassword = false;

  constructor(
    private readonly fb: FormBuilder,
    private readonly authService: AuthService,
    private readonly router: Router,
    private readonly toastController: ToastController,
  ) {}

  get name() {
    return this.form.get('name')!;
  }

  get email() {
    return this.form.get('email')!;
  }

  get password() {
    return this.form.get('password')!;
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  submit(): void {
    if (this.state === 'loading') {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.state = 'loading';
    this.errorMessage = '';

    this.authService.register(this.form.getRawValue()).subscribe({
      next: async () => {
        this.state = 'idle';
        const toast = await this.toastController.create({
          message: 'Cuenta creada. Ahora puedes iniciar sesión.',
          duration: 2500,
          color: 'success',
          position: 'top',
        });
        await toast.present();
        // Sin login automatico: el flujo pedido es registro -> exito -> login manual.
        void this.router.navigateByUrl('/auth/login');
      },
      error: (error: HttpErrorResponse) => {
        this.state = 'error';
        this.errorMessage = mapApiError(error, { 409: 'Este correo ya está registrado.' });
      },
    });
  }
}
