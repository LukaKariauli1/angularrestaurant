import { CurrencyPipe, DOCUMENT } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Api } from '../../../core/services/api';
import { Cart } from '../../../core/services/cart';

@Component({
  imports: [CurrencyPipe, RouterLink, RouterLinkActive],
  selector: 'app-header',
  styleUrl: './header.css',
  templateUrl: './header.html',
})
export class Header {
  private readonly document = inject(DOCUMENT);
  private readonly api = inject(Api);
  readonly cart = inject(Cart);
  private readonly router = inject(Router);
  readonly isDarkMode = signal(this.document.documentElement.classList.contains('dark-theme'));
  readonly isCartOpen = signal(false);
  readonly isProfileMenuOpen = signal(false);
  readonly isSignedIn = this.api.isAuthenticated;

  toggleTheme(): void {
    this.isDarkMode.update((isDarkMode) => !isDarkMode);
    this.document.documentElement.classList.toggle('dark-theme', this.isDarkMode());
  }

  toggleCart(): void {
    const shouldOpen = !this.isCartOpen();
    this.isCartOpen.set(shouldOpen);
    if (shouldOpen && this.isSignedIn()) {
      this.cart.load();
    }
  }

  toggleProfileMenu(): void {
    this.isProfileMenuOpen.update((isOpen) => !isOpen);
  }

  logout(): void {
    this.api.setAccessToken(null);
    this.cart.clear();
    this.isProfileMenuOpen.set(false);
    this.isCartOpen.set(false);
    void this.router.navigateByUrl('/');
  }
}
