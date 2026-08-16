import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';

import { ProductService } from './product.service';
import { environment } from '../../../environments/environment';
import { Product } from '../models/product.model';

describe('ProductService', () => {
  let service: ProductService;
  let httpMock: HttpTestingController;

  const products: Product[] = [
    {
      id: '8f14e1a0-0000-4000-8000-000000000001',
      name: 'Audifonos Inalambricos Aria',
      description: 'Audifonos over-ear con cancelacion de ruido activa.',
      price: 189900,
      imageUrl: 'https://placehold.co/600x600',
      isActive: true,
    },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
    });

    service = TestBed.inject(ProductService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('getActiveProducts hace GET a /products usando la baseUrl de environment', (done) => {
    service.getActiveProducts().subscribe((result) => {
      expect(result).toEqual(products);
      done();
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/products`);
    expect(req.request.method).toBe('GET');
    req.flush(products);
  });

  it('devuelve la lista vacia tal cual la entrega la API (catalogo vacio es valido)', (done) => {
    service.getActiveProducts().subscribe((result) => {
      expect(result).toEqual([]);
      done();
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/products`);
    req.flush([]);
  });
});
