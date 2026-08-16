import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

/**
 * Centraliza la base URL de la API para que ningun servicio de feature
 * (AuthService, ProductService, OrderService, todavia por crear) la repita ni la
 * hardcodee. A proposito minimo: solo get/post, que es lo unico que las features
 * de esta prueba necesitan (ver docs/orders-api.md, docs/products-api.md,
 * docs/authentication.md - ningun endpoint actual usa PUT/DELETE).
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly baseUrl = environment.apiUrl;

  constructor(private readonly http: HttpClient) {}

  get<T>(path: string): Observable<T> {
    return this.http.get<T>(`${this.baseUrl}${path}`);
  }

  post<T>(path: string, body: unknown): Observable<T> {
    return this.http.post<T>(`${this.baseUrl}${path}`, body);
  }
}
