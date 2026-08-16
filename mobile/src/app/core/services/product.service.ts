import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { ApiService } from './api.service';
import { Product } from '../models/product.model';

/**
 * GET /api/products es publico (sin JWT) - ver ProductsController.cs. Este
 * servicio no filtra ni transforma nada: el backend ya devuelve solo productos
 * activos (Stage 4), asi que el frontend confia en esa respuesta tal cual.
 */
@Injectable({ providedIn: 'root' })
export class ProductService {
  constructor(private readonly api: ApiService) {}

  getActiveProducts(): Observable<Product[]> {
    return this.api.get<Product[]>('/products');
  }
}
