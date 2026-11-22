import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Api } from '../../../core/services/api';
import { Cart } from '../../../core/services/cart';
import { Menu } from './menu';

describe('Menu', () => {
  let fixture: ComponentFixture<Menu>;

  const dishes = [
    {
      id: 1,
      name: 'French Onion Soup',
      description: 'Caramelized onion soup',
      price: 14.5,
      image: '/images/soup.jpg',
    },
    {
      id: 2,
      name: 'Steak Frites',
      description: 'Steak with fries',
      price: 39,
      image: '/images/steak.jpg',
    },
  ];

  const categories = [
    { id: 1, name: 'Starters', canDelete: false },
    { id: 2, name: 'Main Courses', canDelete: false },
  ];

  let accessToken: string | null;
  let serverCart: { id: number; quantity: number; product: (typeof dishes)[number] }[];
  let cart: Cart;

  beforeEach(async () => {
    accessToken = null;
    serverCart = [];
    await TestBed.configureTestingModule({
      imports: [Menu],
      providers: [
        provideRouter([]),
        {
          provide: Api,
          useValue: {
            getCategories: () => of({ data: categories }),
            getProducts: ({ categoryId, query }: { categoryId?: number | null; query?: string }) =>
              of({
                data: {
                  products: dishes.filter((dish) => {
                    const matchesCategory =
                      categoryId === null ||
                      categoryId === undefined ||
                      (categoryId === 1 ? dish.id === 1 : dish.id === 2);
                    const text = `${dish.name} ${dish.description}`.toLowerCase();
                    return matchesCategory && (!query || text.includes(query.toLowerCase()));
                  }),
                  hasMore: false,
                },
              }),
            getImageUrl: (image: string) => `https://restaurantapi.stepacademy.ge${image}`,
            getAccessToken: () => accessToken,
            getCart: () =>
              of({
                data: {
                  totalItems: serverCart.reduce((total, item) => total + item.quantity, 0),
                  totalPrice: serverCart.reduce(
                    (total, item) => total + item.product.price * item.quantity,
                    0,
                  ),
                  items: serverCart,
                },
              }),
            addToCart: (productId: number, quantity: number) => {
              const product = dishes.find((dish) => dish.id === productId);
              if (product) {
                const existing = serverCart.find((item) => item.product.id === productId);
                if (existing) {
                  existing.quantity += quantity;
                } else {
                  serverCart.push({ id: serverCart.length + 1, product, quantity });
                }
              }
              return of({ data: { isSuccess: true } });
            },
          },
        },
      ],
    }).compileComponents();

    cart = TestBed.inject(Cart);
    cart.clear();
    fixture = TestBed.createComponent(Menu);
    await fixture.whenStable();
  });

  it('shows the menu and filters dishes by API category id', async () => {
    const buttons = fixture.nativeElement.querySelectorAll('.category-button');
    expect(buttons.length).toBe(2);
    expect(fixture.nativeElement.querySelectorAll('.dish-card').length).toBe(2);
    expect(fixture.nativeElement.querySelector('.dish-price').textContent.trim()).toBe('$14.50');

    const mainCoursesButton = buttons[1] as HTMLButtonElement;
    mainCoursesButton.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.dish-card').length).toBe(1);
    expect(fixture.nativeElement.querySelector('.dish-card h2').textContent).toContain(
      'Steak Frites',
    );
  });

  it('searches dishes within the selected category', async () => {
    (fixture.nativeElement.querySelectorAll('.category-button')[1] as HTMLButtonElement).click();
    await fixture.whenStable();
    fixture.nativeElement.querySelector('.search-button').click();
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('#dish-search') as HTMLInputElement;
    input.value = 'soup';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.dish-card').length).toBe(0);
    expect(fixture.nativeElement.textContent).toContain('No dishes found');
  });

  it('asks the customer to log in before adding a product to the cart', () => {
    const addToCartButton = fixture.nativeElement.querySelector(
      '.add-to-cart-button',
    ) as HTMLButtonElement;

    addToCartButton.click();
    fixture.detectChanges();

    const prompt = fixture.nativeElement.querySelector('[role="status"]') as HTMLElement;
    expect(prompt.textContent).toContain('log in first to add items to your cart');
    expect(prompt.querySelector('a[href="/auth/login"]')?.textContent).toBe('log in');
    expect(prompt.compareDocumentPosition(fixture.nativeElement.querySelector('.dish-grid'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it('updates the quantity independently for each dish and keeps it at least one', () => {
    const firstCard = fixture.nativeElement.querySelectorAll('.dish-card')[0] as HTMLElement;
    const secondCard = fixture.nativeElement.querySelectorAll('.dish-card')[1] as HTMLElement;
    const firstQuantity = firstCard.querySelector('.quantity-control span') as HTMLElement;

    expect(firstQuantity.textContent?.trim()).toBe('1');
    (
      firstCard.querySelector(
        '[aria-label="Increase quantity of French Onion Soup"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    expect(firstQuantity.textContent?.trim()).toBe('2');
    expect(secondCard.querySelector('.quantity-control span')?.textContent?.trim()).toBe('1');

    (
      firstCard.querySelector(
        '[aria-label="Decrease quantity of French Onion Soup"]',
      ) as HTMLButtonElement
    ).click();
    (
      firstCard.querySelector(
        '[aria-label="Decrease quantity of French Onion Soup"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    expect(firstQuantity.textContent?.trim()).toBe('1');
    expect(
      firstCard
        .querySelector('[aria-label="Decrease quantity of French Onion Soup"]')
        ?.hasAttribute('disabled'),
    ).toBe(true);
  });

  it('adds the selected dish quantity to the API cart when signed in', async () => {
    accessToken = 'session-token';
    const firstCard = fixture.nativeElement.querySelector('.dish-card') as HTMLElement;
    (
      firstCard.querySelector(
        '[aria-label="Increase quantity of French Onion Soup"]',
      ) as HTMLButtonElement
    ).click();
    (firstCard.querySelector('.add-to-cart-button') as HTMLButtonElement).click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(cart.items()).toEqual([{ ...dishes[0], cartItemId: 1, quantity: 2 }]);
    expect(cart.itemCount()).toBe(2);
    expect(cart.subtotal()).toBe(29);
    expect(fixture.nativeElement.textContent).toContain('French Onion Soup added to cart.');
  });
});
