import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { BehaviorSubject, Subject, of, throwError } from 'rxjs';

import { CartPage } from './cart.page';
import { CartItem, CartService } from '../../core/services/cart.service';
import { OrderService } from '../../core/services/order.service';
import { CopCurrencyPipe } from '../../shared/pipes/cop-currency.pipe';
import { Product } from '../../core/models/product.model';
import { OrderResponse } from '../../core/models/order.model';

describe('CartPage', () => {
  let fixture: ComponentFixture<CartPage>;
  let component: CartPage;
  let itemsSubject: BehaviorSubject<CartItem[]>;
  let totalSubject: BehaviorSubject<number>;
  let cartServiceSpy: jasmine.SpyObj<CartService>;
  let orderServiceSpy: jasmine.SpyObj<OrderService>;
  let routerSpy: jasmine.SpyObj<Router>;

  const product: Product = {
    id: 'p1',
    name: 'Producto de prueba',
    description: 'desc',
    price: 10000,
    imageUrl: 'https://placehold.co/1',
    isActive: true,
  };

  const orderResponse: OrderResponse = {
    id: 'order-1',
    status: 'Confirmed',
    createdAtUtc: '2026-01-01T00:00:00Z',
    total: 10000,
    items: [{ productId: 'p1', productName: product.name, quantity: 1, unitPrice: 10000, subtotal: 10000 }],
  };

  function configure(initialItems: CartItem[] = []): void {
    itemsSubject = new BehaviorSubject<CartItem[]>(initialItems);
    totalSubject = new BehaviorSubject<number>(
      initialItems.reduce((sum, i) => sum + i.quantity * i.product.price, 0),
    );

    cartServiceSpy = jasmine.createSpyObj<CartService>(
      'CartService',
      ['increment', 'decrement', 'removeProduct', 'clear', 'buildCreateOrderRequest', 'getItems', 'addProduct'],
      { items$: itemsSubject.asObservable(), total$: totalSubject.asObservable() },
    );
    cartServiceSpy.buildCreateOrderRequest.and.returnValue({
      items: initialItems.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
    });

    orderServiceSpy = jasmine.createSpyObj<OrderService>('OrderService', ['createOrder', 'getOrder']);
    routerSpy = jasmine.createSpyObj<Router>('Router', ['navigate']);

    TestBed.configureTestingModule({
      declarations: [CartPage, CopCurrencyPipe],
      providers: [
        { provide: CartService, useValue: cartServiceSpy },
        { provide: OrderService, useValue: orderServiceSpy },
        { provide: Router, useValue: routerSpy },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    });

    fixture = TestBed.createComponent(CartPage);
    component = fixture.componentInstance;
  }

  it('carrito vacio: items$ no tiene elementos', (done) => {
    configure([]);
    fixture.detectChanges();

    component.items$.subscribe((items) => {
      expect(items.length).toBe(0);
      done();
    });
  });

  it('renderiza los items del carrito con su cantidad y producto', (done) => {
    configure([{ product, quantity: 3 }]);
    fixture.detectChanges();

    component.items$.subscribe((items) => {
      expect(items.length).toBe(1);
      expect(items[0].product).toEqual(product);
      expect(items[0].quantity).toBe(3);
      done();
    });
  });

  it('incrementar/decrementar delega en CartService con el productId correcto', () => {
    configure([{ product, quantity: 1 }]);
    fixture.detectChanges();

    component.increment(product.id);
    component.decrement(product.id);

    expect(cartServiceSpy.increment).toHaveBeenCalledWith(product.id);
    expect(cartServiceSpy.decrement).toHaveBeenCalledWith(product.id);
  });

  it('eliminar producto delega en CartService.removeProduct', () => {
    configure([{ product, quantity: 1 }]);
    fixture.detectChanges();

    component.remove(product.id);

    expect(cartServiceSpy.removeProduct).toHaveBeenCalledWith(product.id);
  });

  it('vaciar carrito delega en CartService.clear', () => {
    configure([{ product, quantity: 1 }]);
    fixture.detectChanges();

    component.clear();

    expect(cartServiceSpy.clear).toHaveBeenCalled();
  });

  it('checkout exitoso: crea el pedido, VACIA el carrito y navega al detalle', () => {
    configure([{ product, quantity: 1 }]);
    fixture.detectChanges();
    orderServiceSpy.createOrder.and.returnValue(of(orderResponse));

    component.checkout();

    expect(orderServiceSpy.createOrder).toHaveBeenCalledWith(cartServiceSpy.buildCreateOrderRequest());
    expect(cartServiceSpy.clear).toHaveBeenCalled();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/orders', orderResponse.id]);
    expect(component.checkoutState).toBe('idle');
  });

  it('checkout fallido: NO vacia el carrito y muestra un mensaje amigable', () => {
    configure([{ product, quantity: 1 }]);
    fixture.detectChanges();
    const httpError = new HttpErrorResponse({ status: 404, statusText: 'Not Found' });
    orderServiceSpy.createOrder.and.returnValue(throwError(() => httpError));

    component.checkout();

    expect(cartServiceSpy.clear).not.toHaveBeenCalled();
    expect(component.checkoutState).toBe('error');
    expect(component.errorMessage).toBe('Uno o más productos ya no están disponibles. Actualiza tu carrito.');
  });

  it('el boton de checkout queda bloqueado mientras la solicitud esta en curso (sin doble creacion)', () => {
    configure([{ product, quantity: 1 }]);
    fixture.detectChanges();

    const pending = new Subject<OrderResponse>();
    orderServiceSpy.createOrder.and.returnValue(pending.asObservable());

    component.checkout();
    expect(component.checkoutState).toBe('submitting');

    // Un segundo intento de submit mientras sigue "submitting" no debe volver a
    // llamar a createOrder (evita duplicar el pedido por doble toque).
    component.checkout();
    expect(orderServiceSpy.createOrder).toHaveBeenCalledTimes(1);

    pending.next(orderResponse);
    expect(component.checkoutState).toBe('idle');
  });
});
