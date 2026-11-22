import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Api, Product, unwrapApiResponse } from '../../../core/services/api';
import { Cart } from '../../../core/services/cart';

@Component({
  imports: [CurrencyPipe, RouterLink],
  selector: 'app-menu',
  styleUrl: './menu.css',
  templateUrl: './menu.html',
})
export class Menu {
  private readonly apiService = inject(Api);
  private readonly cart = inject(Cart);

  readonly selectedCategory = signal<number | null>(null);
  readonly searchTerm = signal('');
  readonly isSearchOpen = signal(false);
  readonly showCartLoginMessage = signal(false);
  readonly quantities = signal<Record<number, number>>({});

  readonly categories = rxResource({
    stream: () => this.apiService.getCategories(),
  });

  readonly categoryList = computed(() => {
    const response = this.categories.value();
    return response ? unwrapApiResponse(response) : [];
  });

  readonly dishes = rxResource({
    params: () => ({
      categoryId: this.selectedCategory(),
      query: this.searchTerm(),
    }),
    stream: ({ params }) => this.apiService.getProducts(params),
  });

  readonly filteredDishes = computed(() => {
    const response = this.dishes.value();
    return response ? (unwrapApiResponse(response).products ?? []) : [];
  });

  selectCategory(category: number): void {
    this.selectedCategory.update((current) => (current === category ? null : category));
  }

  imageUrl(image: string): string {
    return this.apiService.getImageUrl(image);
  }

  addToCart(product: Product): void {
    if (!this.apiService.getAccessToken()) {
      this.showCartLoginMessage.set(true);
      return;
    }

    const quantity = this.quantities()[product.id] ?? 1;
    this.cart.add(product, quantity);
    this.showCartLoginMessage.set(false);
  }

  updateQuantity(productId: number, change: number): void {
    this.quantities.update((quantities) => ({
      ...quantities,
      [productId]: Math.max(1, (quantities[productId] ?? 1) + change),
    }));
  }

  toggleSearch(): void {
    const isOpen = !this.isSearchOpen();
    this.isSearchOpen.set(isOpen);

    if (!isOpen) {
      this.searchTerm.set('');
    }
  }

  updateSearch(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.searchTerm.set(event.target.value);
    }
  }
}
