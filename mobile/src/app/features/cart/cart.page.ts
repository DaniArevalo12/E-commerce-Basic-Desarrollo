import { Component } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';

import { CartService, CartItem } from '../../core/services/cart.service';
import { OrderService } from '../../core/services/order.service';
import { mapApiError } from '../../shared/utils/api-error.util';

type CheckoutState = 'idle' | 'submitting' | 'error';

@Component({
  selector: 'app-cart',
  templateUrl: 'cart.page.html',
  styleUrls: ['cart.page.scss'],
  standalone: false,
})
export class CartPage {
  readonly items$: Observable<CartItem[]> = this.cartService.items$;
  readonly total$: Observable<number> = this.cartService.total$;

  checkoutState: CheckoutState = 'idle';
  errorMessage = '';

  constructor(
    private readonly cartService: CartService,
    private readonly orderService: OrderService,
    private readonly router: Router,
  ) {}

  increment(productId: string): void {
    this.cartService.increment(productId);
  }

  decrement(productId: string): void {
    this.cartService.decrement(productId);
  }

  remove(productId: string): void {
    this.cartService.removeProduct(productId);
  }

  clear(): void {
    this.cartService.clear();
  }

  checkout(): void {
    if (this.checkoutState === 'submitting') {
      return; // evita doble creacion del pedido por doble toque
    }

    this.checkoutState = 'submitting';
    this.errorMessage = '';

    const request = this.cartService.buildCreateOrderRequest();

    this.orderService.createOrder(request).subscribe({
      next: (order) => {
        this.checkoutState = 'idle';
        // El carrito SOLO se vacia despues de confirmar el 201 Created.
        this.cartService.clear();
        void this.router.navigate(['/orders', order.id]);
      },
      error: (error: HttpErrorResponse) => {
        this.checkoutState = 'error';
        this.errorMessage = mapApiError(error, {
          404: 'Uno o más productos ya no están disponibles. Actualiza tu carrito.',
        });
        // A proposito: el carrito NO se toca aqui. Si el POST falla, el usuario
        // no debe perder lo que tenia agregado.
      },
    });
  }
}
