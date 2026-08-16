import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { OrderService } from '../../core/services/order.service';
import { OrderResponse } from '../../core/models/order.model';
import { mapApiError } from '../../shared/utils/api-error.util';

type OrderDetailState = 'none' | 'loading' | 'success' | 'error';

/**
 * Pantalla minima de confirmacion de compra (Stage 9): muestra el pedido recien
 * creado cuando CartPage.checkout() navega aqui con /orders/:id. Sin id en la
 * ruta, muestra un estado neutro -el listado completo "Mis pedidos" no es parte
 * de esta etapa (fuera del alcance de "Carrito funcional").
 */
@Component({
  selector: 'app-orders',
  templateUrl: 'orders.page.html',
  styleUrls: ['orders.page.scss'],
  standalone: false,
})
export class OrdersPage implements OnInit {
  state: OrderDetailState = 'none';
  order: OrderResponse | null = null;
  errorMessage = '';

  constructor(
    private readonly route: ActivatedRoute,
    private readonly orderService: OrderService,
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.state = 'none';
      return;
    }

    this.state = 'loading';
    this.orderService.getOrder(id).subscribe({
      next: (order) => {
        this.order = order;
        this.state = 'success';
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage = mapApiError(error, { 404: 'No encontramos ese pedido.' });
        this.state = 'error';
      },
    });
  }
}
