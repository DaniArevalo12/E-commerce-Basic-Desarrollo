import { Component, OnInit } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

import { ProductService } from '../../core/services/product.service';
import { Product } from '../../core/models/product.model';
import { mapApiError } from '../../shared/utils/api-error.util';

type ProductsState = 'loading' | 'success' | 'empty' | 'error';

@Component({
  selector: 'app-products',
  templateUrl: 'products.page.html',
  styleUrls: ['products.page.scss'],
  standalone: false,
})
export class ProductsPage implements OnInit {
  state: ProductsState = 'loading';
  products: Product[] = [];
  errorMessage = '';

  constructor(private readonly productService: ProductService) {}

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.state = 'loading';
    this.errorMessage = '';

    this.productService.getActiveProducts().subscribe({
      next: (products) => {
        this.products = products;
        this.state = products.length === 0 ? 'empty' : 'success';
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage = mapApiError(error);
        this.state = 'error';
      },
    });
  }
}
