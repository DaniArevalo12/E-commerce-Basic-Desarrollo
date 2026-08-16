import { TestBed } from '@angular/core/testing';

import { CartService } from './cart.service';
import { Product } from '../models/product.model';

describe('CartService', () => {
  let service: CartService;

  const productA: Product = {
    id: 'a',
    name: 'Producto A',
    description: 'desc A',
    price: 10000,
    imageUrl: 'https://placehold.co/a',
    isActive: true,
  };

  const productB: Product = {
    id: 'b',
    name: 'Producto B',
    description: 'desc B',
    price: 25000,
    imageUrl: 'https://placehold.co/b',
    isActive: true,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CartService);
  });

  it('agregar un producto nuevo crea una linea con cantidad 1', () => {
    service.addProduct(productA);

    const items = service.getItems();
    expect(items.length).toBe(1);
    expect(items[0].product).toEqual(productA);
    expect(items[0].quantity).toBe(1);
  });

  it('agregar el mismo producto dos veces incrementa la cantidad en vez de duplicar la linea', () => {
    service.addProduct(productA);
    service.addProduct(productA);

    const items = service.getItems();
    expect(items.length).toBe(1);
    expect(items[0].quantity).toBe(2);
  });

  it('incrementar cantidad', () => {
    service.addProduct(productA);
    service.increment(productA.id);

    expect(service.getItems()[0].quantity).toBe(2);
  });

  it('decrementar cantidad', () => {
    service.addProduct(productA);
    service.increment(productA.id);
    service.decrement(productA.id);

    expect(service.getItems()[0].quantity).toBe(1);
  });

  it('no permite bajar de 1 (el boton "-" en 1 no hace nada, no elimina la linea)', () => {
    service.addProduct(productA);
    service.decrement(productA.id);
    service.decrement(productA.id);

    const items = service.getItems();
    expect(items.length).toBe(1);
    expect(items[0].quantity).toBe(1);
  });

  it('eliminar producto lo quita del carrito', () => {
    service.addProduct(productA);
    service.addProduct(productB);

    service.removeProduct(productA.id);

    const items = service.getItems();
    expect(items.length).toBe(1);
    expect(items[0].product.id).toBe(productB.id);
  });

  it('vaciar carrito deja la lista vacia', () => {
    service.addProduct(productA);
    service.addProduct(productB);

    service.clear();

    expect(service.getItems()).toEqual([]);
  });

  it('itemCount$ refleja la suma de cantidades, no el numero de lineas', (done) => {
    service.addProduct(productA);
    service.increment(productA.id); // A x2
    service.addProduct(productB); // B x1

    service.itemCount$.subscribe((count) => {
      expect(count).toBe(3);
      done();
    });
  });

  it('total$ es la suma de (cantidad x precio) de cada linea, usando el precio del Product del catalogo', (done) => {
    service.addProduct(productA); // 10000 x 1
    service.increment(productA.id); // 10000 x 2 = 20000
    service.addProduct(productB); // 25000 x 1

    service.total$.subscribe((total) => {
      expect(total).toBe(20000 + 25000);
      done();
    });
  });

  it('buildCreateOrderRequest() solo expone productId y quantity, nunca precios', () => {
    service.addProduct(productA);
    service.increment(productA.id);
    service.addProduct(productB);

    const request = service.buildCreateOrderRequest();

    expect(request).toEqual({
      items: [
        { productId: productA.id, quantity: 2 },
        { productId: productB.id, quantity: 1 },
      ],
    });
    // Verificacion explicita de que ninguna propiedad de precio se filtro.
    const serialized = JSON.stringify(request);
    expect(serialized).not.toContain('price');
    expect(serialized).not.toContain('Price');
    expect(serialized).not.toContain('total');
  });
});
