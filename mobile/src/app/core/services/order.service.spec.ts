import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';

import { OrderService } from './order.service';
import { CartService } from './cart.service';
import { environment } from '../../../environments/environment';
import { Product } from '../models/product.model';
import { OrderResponse } from '../models/order.model';

describe('OrderService', () => {
  let orderService: OrderService;
  let cartService: CartService;
  let httpMock: HttpTestingController;

  const productA: Product = {
    id: 'a',
    name: 'Producto A',
    description: 'desc',
    price: 189900,
    imageUrl: 'https://placehold.co/a',
    isActive: true,
  };

  const orderResponse: OrderResponse = {
    id: 'order-1',
    status: 'Confirmed',
    createdAtUtc: '2026-01-01T00:00:00Z',
    total: 379800,
    items: [{ productId: 'a', productName: 'Producto A', quantity: 2, unitPrice: 189900, subtotal: 379800 }],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    orderService = TestBed.inject(OrderService);
    cartService = TestBed.inject(CartService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('createOrder hace POST a /orders con el body recibido', (done) => {
    orderService.createOrder({ items: [{ productId: 'a', quantity: 2 }] }).subscribe((result) => {
      expect(result).toEqual(orderResponse);
      done();
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/orders`);
    expect(req.request.method).toBe('POST');
    req.flush(orderResponse);
  });

  it('getOrder hace GET a /orders/{id}', (done) => {
    orderService.getOrder('order-1').subscribe((result) => {
      expect(result).toEqual(orderResponse);
      done();
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/orders/order-1`);
    expect(req.request.method).toBe('GET');
    req.flush(orderResponse);
  });

  it('el request generado desde CartService.buildCreateOrderRequest() SOLO contiene productId y quantity - nunca precios ni totales', () => {
    // Simula el flujo real: agregar productos con precio conocido, incrementar
    // cantidad, y construir lo que se enviaria a POST /orders.
    cartService.addProduct(productA);
    cartService.increment(productA.id);

    orderService.createOrder(cartService.buildCreateOrderRequest()).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/orders`);
    const sentBody = req.request.body;

    expect(sentBody).toEqual({ items: [{ productId: 'a', quantity: 2 }] });

    // Verificacion explicita de ausencia de cualquier campo de precio/total en
    // el JSON serializado que realmente viaja por HTTP -no solo en el tipo.
    const serialized = JSON.stringify(sentBody);
    expect(serialized).not.toMatch(/price/i);
    expect(serialized).not.toMatch(/subtotal/i);
    expect(serialized).not.toMatch(/total/i);
    expect(serialized).not.toMatch(/userId/i);

    req.flush(orderResponse);
  });
});
