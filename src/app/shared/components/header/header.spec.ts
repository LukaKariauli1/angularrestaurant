import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { Api } from '../../../core/services/api';
import { Router } from '@angular/router';
import { Cart } from '../../../core/services/cart';
import { Header } from './header';
import { of } from 'rxjs';

describe('Header', () => {
  let component: Header;
  let fixture: ComponentFixture<Header>;
  let cart: Cart;
  const isAuthenticated = signal(false);
  const setAccessToken = vi.fn();
  const getCart = vi.fn(() =>
    of({
      data: {
        totalItems: 2,
        totalPrice: 29,
        items: [
          {
            id: 8,
            quantity: 2,
            product: {
              id: 1,
              name: 'French Onion Soup',
              description: 'Soup',
              price: 14.5,
              image: null,
            },
          },
        ],
      },
    }),
  );
  const checkout = vi.fn(() => of({ data: { isSuccess: true } }));

  beforeEach(async () => {
    isAuthenticated.set(false);
    setAccessToken.mockReset();
    getCart.mockClear();
    checkout.mockClear();
    setAccessToken.mockImplementation((token: string | null) => {
      isAuthenticated.set(Boolean(token));
    });
    await TestBed.configureTestingModule({
      imports: [Header],
      providers: [
        provideRouter([]),
        {
          provide: Api,
          useValue: {
            isAuthenticated,
            getAccessToken: () => null,
            setAccessToken,
            getCart,
            addToCart: () => of({ data: { isSuccess: true } }),
            updateCartQuantity: () => of({ data: { isSuccess: true } }),
            removeFromCart: () => of({ data: { isSuccess: true } }),
            checkout,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Header);
    component = fixture.componentInstance;
    cart = TestBed.inject(Cart);
    cart.clear();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('links to the Home, Menu, Contact, and sign-in pages', () => {
    const links = fixture.nativeElement.querySelectorAll('nav a');

    expect(Array.from(links, (link) => (link as HTMLAnchorElement).textContent?.trim())).toEqual([
      'Home',
      'Menu',
      'Contact',
      'Sign in',
    ]);
    expect((links[1] as HTMLAnchorElement).getAttribute('href')).toBe('/menu');
    expect((links[2] as HTMLAnchorElement).getAttribute('href')).toBe('/contact');
    expect((links[3] as HTMLAnchorElement).getAttribute('href')).toBe('/auth/login');
    expect(fixture.nativeElement.querySelector('.navigation-dropdown')).toBeNull();
  });

  it('switches between light and dark mode', () => {
    const button = fixture.nativeElement.querySelector('.theme-toggle') as HTMLButtonElement;
    const initialMode = component.isDarkMode();

    button.click();
    fixture.detectChanges();
    expect(component.isDarkMode()).toBe(!initialMode);
    expect(document.documentElement.classList.contains('dark-theme')).toBe(component.isDarkMode());

    button.click();
    fixture.detectChanges();
    expect(document.documentElement.classList.contains('dark-theme')).toBe(component.isDarkMode());
  });

  it('opens the cart panel with a login prompt when signed out', () => {
    const button = fixture.nativeElement.querySelector('.cart-toggle') as HTMLButtonElement;

    button.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.cart-panel')?.textContent).toContain(
      'Please log in to access your cart.',
    );
    expect(fixture.nativeElement.querySelector('.cart-panel a')?.getAttribute('href')).toBe(
      '/auth/login',
    );
  });

  it('shows signed-in cart items, quantities, and subtotal', () => {
    isAuthenticated.set(true);
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.cart-toggle') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(getCart).toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('.cart-count')?.textContent?.trim()).toBe('2');
    expect(fixture.nativeElement.querySelector('.cart-panel')?.textContent).toContain(
      'French Onion Soup',
    );
    expect(
      fixture.nativeElement
        .querySelector('.cart-panel')
        ?.parentElement?.classList.contains('site-header'),
    ).toBe(true);
    expect(fixture.nativeElement.querySelector('.cart-subtotal')?.textContent).toContain('$29.00');
    expect(fixture.nativeElement.querySelector('.checkout-button')?.textContent).toContain(
      'Checkout',
    );
  });

  it('submits checkout and dismisses the success message after a few seconds', () => {
    isAuthenticated.set(true);
    fixture.detectChanges();

    vi.useFakeTimers();
    (fixture.nativeElement.querySelector('.cart-toggle') as HTMLButtonElement).click();
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.checkout-button') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(checkout).toHaveBeenCalledOnce();
    expect(cart.items()).toEqual([]);
    expect(cart.notice()).toBe('Checkout completed successfully.');

    vi.advanceTimersByTime(4000);
    expect(cart.notice()).toBe('');
    vi.useRealTimers();
  });

  it('replaces the sign-in link with My profile when signed in', () => {
    isAuthenticated.set(true);
    fixture.detectChanges();

    const profileButton = fixture.nativeElement.querySelector(
      '.profile-menu-toggle',
    ) as HTMLButtonElement;
    expect(profileButton.textContent?.trim()).toBe('My profile');
    const links = Array.from(
      fixture.nativeElement.querySelectorAll('nav a'),
    ) as HTMLAnchorElement[];
    expect(links.some((link) => link.textContent?.trim() === 'Sign in')).toBe(false);

    isAuthenticated.set(false);
    fixture.detectChanges();
  });

  it('clears the session and closes the profile menu when logging out', () => {
    isAuthenticated.set(true);
    cart.load();
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.profile-menu-toggle') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.profile-menu-options')).toBeTruthy();

    (
      fixture.nativeElement.querySelector('.profile-menu-options button') as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    expect(setAccessToken).toHaveBeenCalledWith(null);
    expect(isAuthenticated()).toBe(false);
    expect(cart.items()).toEqual([]);
    expect(fixture.nativeElement.querySelector('.profile-menu-options')).toBeNull();
    expect(fixture.nativeElement.querySelector('nav a[href="/auth/login"]')).toBeTruthy();
  });
});
