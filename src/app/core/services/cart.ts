import { Injectable, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';
import {
  Api,
  CartResponse,
  OperationResult,
  Product,
  getApiErrorMessage,
  unwrapApiResponse,
} from './api';

export interface CartItem extends Product {
  cartItemId: number;
  quantity: number;
}

@Injectable({ providedIn: 'root' })
export class Cart {
  private readonly api = inject(Api);
  private noticeTimeout: ReturnType<typeof setTimeout> | null = null;

  readonly items = signal<CartItem[]>([]);
  readonly itemCount = computed(() =>
    this.items().reduce((total, item) => total + item.quantity, 0),
  );
  readonly subtotal = computed(() =>
    this.items().reduce((total, item) => total + item.price * item.quantity, 0),
  );
  readonly isLoading = signal(false);
  readonly isBusy = signal(false);
  readonly error = signal('');
  readonly notice = signal('');

  load(): void {
    this.error.set('');
    this.isLoading.set(true);
    this.api
      .getCart()
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (response) => this.setCart(unwrapApiResponse(response)),
        error: (error: unknown) =>
          this.error.set(getApiErrorMessage(error, 'Unable to load your cart.')),
      });
  }

  add(product: Product, quantity: number): void {
    this.clearNotice();
    this.runOperation(
      this.api.addToCart(product.id, quantity),
      'Unable to add this item to your cart.',
      () => {
        this.showNotice(`${product.name ?? 'Item'} added to cart.`);
        this.load();
      },
    );
  }

  updateQuantity(cartItemId: number, quantity: number): void {
    if (quantity < 1) {
      this.remove(cartItemId);
      return;
    }

    this.runOperation(
      this.api.updateCartQuantity(cartItemId, quantity),
      'Unable to update the cart quantity.',
      () => this.load(),
    );
  }

  remove(cartItemId: number): void {
    this.runOperation(
      this.api.removeFromCart(cartItemId),
      'Unable to remove this item from your cart.',
      () => this.load(),
    );
  }

  checkout(): void {
    this.clearNotice();
    this.runOperation(this.api.checkout(), 'Unable to complete checkout.', () => {
      this.items.set([]);
      this.showNotice('Checkout completed successfully.');
    });
  }

  clear(): void {
    this.items.set([]);
    this.error.set('');
    this.clearNotice();
  }

  private setCart(cart: CartResponse): void {
    this.items.set(
      (cart.items ?? []).map(({ id, quantity, product }) => ({
        ...product,
        cartItemId: id,
        quantity,
      })),
    );
  }

  private showNotice(message: string): void {
    this.clearNotice();
    this.notice.set(message);
    this.noticeTimeout = setTimeout(() => {
      this.notice.set('');
      this.noticeTimeout = null;
    }, 4000);
  }

  private clearNotice(): void {
    if (this.noticeTimeout !== null) {
      clearTimeout(this.noticeTimeout);
      this.noticeTimeout = null;
    }

    this.notice.set('');
  }

  private runOperation(
    request: ReturnType<Api['checkout']>,
    fallback: string,
    onSuccess: (result: OperationResult) => void,
  ): void {
    this.error.set('');
    this.isBusy.set(true);
    request.pipe(finalize(() => this.isBusy.set(false))).subscribe({
      next: (response) => {
        const result = unwrapApiResponse(response);
        if (!result.isSuccess) {
          this.error.set(result.error?.message || fallback);
          return;
        }

        onSuccess(result);
      },
      error: (error: unknown) => this.error.set(getApiErrorMessage(error, fallback)),
    });
  }
}
