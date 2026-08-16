import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ToastController } from '@ionic/angular';
import { Subject, of, throwError } from 'rxjs';

import { ProductsPage } from './products.page';
import { ProductService } from '../../core/services/product.service';
import { CartService } from '../../core/services/cart.service';
import { CopCurrencyPipe } from '../../shared/pipes/cop-currency.pipe';
import { Product } from '../../core/models/product.model';

describe('ProductsPage', () => {
  let fixture: ComponentFixture<ProductsPage>;
  let component: ProductsPage;
  let productServiceSpy: jasmine.SpyObj<ProductService>;
  let cartServiceSpy: jasmine.SpyObj<CartService>;
  let toastControllerSpy: jasmine.SpyObj<ToastController>;
  let toastPresentSpy: jasmine.Spy;

  const product: Product = {
    id: '8f14e1a0-0000-4000-8000-000000000001',
    name: 'Producto de prueba',
    description: 'Descripcion de prueba',
    price: 100000,
    imageUrl: 'https://placehold.co/600x600',
    isActive: true,
  };

  function configureWith(response$: ReturnType<ProductService['getActiveProducts']>): void {
    productServiceSpy = jasmine.createSpyObj<ProductService>('ProductService', ['getActiveProducts']);
    productServiceSpy.getActiveProducts.and.returnValue(response$);

    cartServiceSpy = jasmine.createSpyObj<CartService>('CartService', ['addProduct']);

    toastPresentSpy = jasmine.createSpy('present').and.resolveTo();
    toastControllerSpy = jasmine.createSpyObj<ToastController>('ToastController', ['create']);
    toastControllerSpy.create.and.resolveTo({ present: toastPresentSpy } as never);

    TestBed.configureTestingModule({
      declarations: [ProductsPage, CopCurrencyPipe],
      providers: [
        { provide: ProductService, useValue: productServiceSpy },
        { provide: CartService, useValue: cartServiceSpy },
        { provide: ToastController, useValue: toastControllerSpy },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    });

    fixture = TestBed.createComponent(ProductsPage);
    component = fixture.componentInstance;
  }

  it('estado "loading" mientras la respuesta de la API todavia no llega', () => {
    const pending = new Subject<Product[]>();
    configureWith(pending.asObservable());

    fixture.detectChanges(); // dispara ngOnInit -> loadProducts()

    expect(component.state).toBe('loading');
  });

  it('estado "success" con los productos cuando la API responde con datos', () => {
    configureWith(of([product]));

    fixture.detectChanges();

    expect(component.state).toBe('success');
    expect(component.products).toEqual([product]);
  });

  it('estado "empty" cuando la API responde con un catalogo vacio (resultado valido, no error)', () => {
    configureWith(of([]));

    fixture.detectChanges();

    expect(component.state).toBe('empty');
  });

  it('estado "error" con mensaje amigable cuando la API falla, sin exponer detalles internos', () => {
    const httpError = new HttpErrorResponse({ status: 0, statusText: 'Unknown Error' });
    configureWith(throwError(() => httpError));

    fixture.detectChanges();

    expect(component.state).toBe('error');
    expect(component.errorMessage).toBe('No pudimos conectarnos. Intenta nuevamente.');
  });

  it('loadProducts() permite reintentar tras un error', () => {
    configureWith(of([product]));
    fixture.detectChanges();

    component.state = 'error';
    component.loadProducts();

    expect(component.state).toBe('success');
    expect(component.products).toEqual([product]);
  });

  it('addToCart() agrega el producto al CartService y muestra feedback visual (toast)', async () => {
    configureWith(of([product]));
    fixture.detectChanges();

    await component.addToCart(product);

    expect(cartServiceSpy.addProduct).toHaveBeenCalledWith(product);
    expect(toastControllerSpy.create).toHaveBeenCalled();
    expect(toastPresentSpy).toHaveBeenCalled();
  });
});
