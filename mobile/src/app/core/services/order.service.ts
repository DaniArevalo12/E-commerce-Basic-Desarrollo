import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { ApiService } from './api.service';
import { CreateOrderRequest, OrderResponse } from '../models/order.model';

/**
 * POST /api/orders y GET /api/orders/{id} exigen JWT (Stage 5) - el
 * AuthInterceptor (Stage 7) ya adjunta el Bearer automaticamente, este servicio
 * no necesita saber nada de tokens.
 */
@Injectable({ providedIn: 'root' })
export class OrderService {
  constructor(private readonly api: ApiService) {}

  createOrder(request: CreateOrderRequest): Observable<OrderResponse> {
    return this.api.post<OrderResponse>('/orders', request);
  }

  getOrder(id: string): Observable<OrderResponse> {
    return this.api.get<OrderResponse>(`/orders/${id}`);
  }
}
