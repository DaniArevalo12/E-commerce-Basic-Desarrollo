import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { Product } from '../models/product.model';
import { CreateOrderRequest } from '../models/order.model';

export interface CartItem {
  product: Product;
  quantity: number;
}

/**
 * Estado en memoria (BehaviorSubject), NO persistido en Ionic Storage/
 * localStorage: el blueprint no lo exige explicitamente para esta prueba y
 * persistir un carrito con precios de catalogo "congelados" entre sesiones
 * introduciria una fuente de verdad adicional a mantener sincronizada sin
 * necesidad real -el precio que importa siempre es el que el backend confirma
 * al momento de crear el pedido (ver server-authoritative pricing en
 * docs/orders-api.md), no el que el carrito recuerde de una sesion anterior.
 * Reinicia al recargar la app, comportamiento aceptado para esta prueba.
 *
 * Reutiliza directamente el modelo Product de Stage 8 - no existe un
 * "CartProduct" separado ni una copia de sus campos.
 */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly itemsSubject = new BehaviorSubject<CartItem[]>([]);

  readonly items$: Observable<CartItem[]> = this.itemsSubject.asObservable();

  readonly itemCount$: Observable<number> = this.items$.pipe(
    map((items) => items.reduce((sum, item) => sum + item.quantity, 0)),
  );

  readonly total$: Observable<number> = this.items$.pipe(
    map((items) => items.reduce((sum, item) => sum + item.quantity * item.product.price, 0)),
  );

  getItems(): CartItem[] {
    return this.itemsSubject.value;
  }

  /** Si el producto no estaba, crea una linea con cantidad 1; si ya estaba, incrementa. */
  addProduct(product: Product): void {
    const items = this.itemsSubject.value;
    const existing = items.find((item) => item.product.id === product.id);

    if (existing) {
      this.setQuantity(product.id, existing.quantity + 1);
      return;
    }

    this.itemsSubject.next([...items, { product, quantity: 1 }]);
  }

  increment(productId: string): void {
    const item = this.itemsSubject.value.find((i) => i.product.id === productId);
    if (item) {
      this.setQuantity(productId, item.quantity + 1);
    }
  }

  /**
   * Decrementa sin bajar de 1: en 1, no hace nada (el boton "-" queda sin efecto,
   * no elimina la linea de forma implicita). Eliminar es una accion explicita
   * separada (removeProduct), para que el usuario nunca pierda un producto del
   * carrito por un toque accidental en "-".
   */
  decrement(productId: string): void {
    const item = this.itemsSubject.value.find((i) => i.product.id === productId);
    if (item) {
      this.setQuantity(productId, item.quantity - 1);
    }
  }

  private setQuantity(productId: string, quantity: number): void {
    if (quantity < 1) {
      return;
    }

    this.itemsSubject.next(
      this.itemsSubject.value.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item,
      ),
    );
  }

  removeProduct(productId: string): void {
    this.itemsSubject.next(this.itemsSubject.value.filter((item) => item.product.id !== productId));
  }

  clear(): void {
    this.itemsSubject.next([]);
  }

  /**
   * Unico punto donde el carrito se traduce a lo que el backend espera. Solo
   * productId/quantity -exactamente lo que CreateOrderItemRequest acepta, nada
   * de unitPrice/subtotal/total: esos los calcula el backend siempre desde
   * Product.Price en PostgreSQL (ver docs/orders-api.md).
   */
  buildCreateOrderRequest(): CreateOrderRequest {
    return {
      items: this.itemsSubject.value.map((item) => ({
        productId: item.product.id,
        quantity: item.quantity,
      })),
    };
  }
}
