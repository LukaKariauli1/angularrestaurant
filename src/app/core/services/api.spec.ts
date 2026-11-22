import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Api } from './api';
import { API_CONFIG } from './api.config';

describe('Api', () => {
  let service: Api;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    sessionStorage.removeItem('step-restaurant.access-token');
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: API_CONFIG,
          useValue: {
            baseUrl: 'https://restaurantapi.stepacademy.ge',
            stepKey: 'test-public-key',
          },
        },
      ],
    });
    service = TestBed.inject(Api);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('sends login credentials to the new API with the configured key header', () => {
    service.login({ email: 'person@example.com', password: 'password123' }).subscribe();

    const request = httpTestingController.expectOne(
      'https://restaurantapi.stepacademy.ge/api/auth/login',
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('X-STEP-KEY')).toBe('test-public-key');
    expect(request.request.body).toEqual({
      email: 'person@example.com',
      password: 'password123',
    });
    request.flush({
      data: { accessToken: 'access', refreshToken: 'refresh', isVerified: true },
      meta: {},
    });
  });

  it('sends registration fields using the API contract', () => {
    service
      .register({
        firstName: 'Taylor',
        lastName: 'Example',
        email: 'person@example.com',
        password: 'password123',
      })
      .subscribe();

    const request = httpTestingController.expectOne(
      'https://restaurantapi.stepacademy.ge/api/auth/register',
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      firstName: 'Taylor',
      lastName: 'Example',
      email: 'person@example.com',
      password: 'password123',
    });
    request.flush({ token: 'verification-token' });
  });

  it('encodes the email in the password recovery path', () => {
    service.forgotPassword('person+test@example.com').subscribe();

    const request = httpTestingController.expectOne(
      'https://restaurantapi.stepacademy.ge/api/auth/forgot-password/person%2Btest%40example.com',
    );
    expect(request.request.method).toBe('POST');
    request.flush('If the account exists, an email was sent.');
  });

  it('loads products from the new API and filters by category and search query', () => {
    service.getProducts({ categoryId: 4, query: 'soup' }).subscribe();

    const request = httpTestingController.expectOne(
      (candidate) =>
        candidate.url === 'https://restaurantapi.stepacademy.ge/api/products/filter' &&
        candidate.params.get('CategoryId') === '4' &&
        candidate.params.get('Query') === 'soup',
    );
    expect(request.request.headers.get('X-STEP-KEY')).toBe('test-public-key');
    request.flush({ data: { products: [], hasMore: false }, meta: {} });
  });

  it('loads categories from the new API', () => {
    service.getCategories().subscribe();

    const request = httpTestingController.expectOne(
      'https://restaurantapi.stepacademy.ge/api/categories',
    );
    expect(request.request.headers.get('X-STEP-KEY')).toBe('test-public-key');
    request.flush({ data: [{ id: 1, name: 'Starters', canDelete: false }], meta: {} });
  });

  it('loads the signed-in user profile with the bearer access token', () => {
    service.setAccessToken('user-access-token');
    service.getProfile().subscribe();

    const request = httpTestingController.expectOne(
      'https://restaurantapi.stepacademy.ge/api/users/profile',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.headers.get('X-STEP-KEY')).toBe('test-public-key');
    expect(request.request.headers.get('Authorization')).toBe('Bearer user-access-token');
    request.flush({
      data: {
        id: 7,
        firstName: 'Taylor',
        lastName: 'Example',
        email: 'person@example.com',
        phoneNumber: null,
        picture: null,
        address: null,
        age: null,
      },
    });
  });

  it('saves profile fields with the API edit contract and bearer token', () => {
    service.setAccessToken('user-access-token');
    service
      .updateProfile({
        firstName: 'Taylor',
        lastName: 'Example',
        phoneNumber: '+995555000000',
        address: 'Tbilisi',
        age: 30,
      })
      .subscribe();

    const request = httpTestingController.expectOne(
      'https://restaurantapi.stepacademy.ge/api/users/edit',
    );
    expect(request.request.method).toBe('PUT');
    expect(request.request.headers.get('Authorization')).toBe('Bearer user-access-token');
    expect(request.request.body).toEqual({
      firstName: 'Taylor',
      lastName: 'Example',
      phoneNumber: '+995555000000',
      address: 'Tbilisi',
      age: 30,
    });
    request.flush({ data: { isSuccess: true }, meta: {} });
  });

  it('uses the authenticated cart endpoints and submits checkout', () => {
    service.setAccessToken('cart-access-token');

    service.getCart().subscribe();
    const getRequest = httpTestingController.expectOne(
      'https://restaurantapi.stepacademy.ge/api/cart',
    );
    expect(getRequest.request.method).toBe('GET');
    expect(getRequest.request.headers.get('Authorization')).toBe('Bearer cart-access-token');
    expect(getRequest.request.headers.get('X-STEP-KEY')).toBe('test-public-key');
    getRequest.flush({ data: { totalItems: 0, totalPrice: 0, items: [] } });

    service.addToCart(12, 3).subscribe();
    const addRequest = httpTestingController.expectOne(
      'https://restaurantapi.stepacademy.ge/api/cart/add-to-cart',
    );
    expect(addRequest.request.method).toBe('POST');
    expect(addRequest.request.body).toEqual({ productId: 12, quantity: 3 });
    expect(addRequest.request.headers.get('Authorization')).toBe('Bearer cart-access-token');
    addRequest.flush({ data: { isSuccess: true } });

    service.updateCartQuantity(7, 4).subscribe();
    const updateRequest = httpTestingController.expectOne(
      'https://restaurantapi.stepacademy.ge/api/cart/edit-quantity',
    );
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.body).toEqual({ itemId: 7, quantity: 4 });
    updateRequest.flush({ data: { isSuccess: true } });

    service.removeFromCart(7).subscribe();
    const removeRequest = httpTestingController.expectOne(
      'https://restaurantapi.stepacademy.ge/api/cart/remove-from-cart/7',
    );
    expect(removeRequest.request.method).toBe('DELETE');
    removeRequest.flush({ data: { isSuccess: true } });

    service.checkout().subscribe();
    const checkoutRequest = httpTestingController.expectOne(
      'https://restaurantapi.stepacademy.ge/api/cart/checkout',
    );
    expect(checkoutRequest.request.method).toBe('POST');
    expect(checkoutRequest.request.body).toBeNull();
    expect(checkoutRequest.request.headers.get('Authorization')).toBe('Bearer cart-access-token');
    checkoutRequest.flush({ data: { isSuccess: true } });
  });

  it('loads the current role and uses authenticated product management endpoints', () => {
    service.setAccessToken('admin-access-token');

    service.getCurrentUser().subscribe();
    const userRequest = httpTestingController.expectOne(
      'https://restaurantapi.stepacademy.ge/api/users/me',
    );
    expect(userRequest.request.headers.get('Authorization')).toMatch(/^Bearer /);
    userRequest.flush({
      data: { id: 2, firstName: 'Admin', lastName: null, email: null, role: '1' },
    });

    service.getProduct(5).subscribe();
    const getProductRequest = httpTestingController.expectOne(
      'https://restaurantapi.stepacademy.ge/api/products/5',
    );
    expect(getProductRequest.request.method).toBe('GET');
    getProductRequest.flush({
      data: {
        id: 5,
        name: 'Soup',
        description: 'Soup',
        price: 12,
        image: null,
        vegetarian: true,
        spiciness: 0,
        method: null,
        ingredients: [],
        categoryId: 1,
      },
    });

    const productDetails = {
      name: 'Soup',
      description: 'Soup',
      vegetarian: true,
      spiciness: 0,
      price: 12,
      image: null,
      method: null,
      ingredients: ['Onion'],
      categoryId: 1,
    };
    service.createProduct(productDetails).subscribe();
    const createRequest = httpTestingController.expectOne(
      'https://restaurantapi.stepacademy.ge/api/products',
    );
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual(productDetails);
    expect(createRequest.request.headers.get('Authorization')).toMatch(/^Bearer /);
    createRequest.flush({
      data: { id: 5, name: 'Soup', description: 'Soup', price: 12, image: null },
    });

    service.updateProduct(5, productDetails).subscribe();
    const updateRequest = httpTestingController.expectOne(
      'https://restaurantapi.stepacademy.ge/api/products/5',
    );
    expect(updateRequest.request.method).toBe('PUT');
    expect(updateRequest.request.body).toEqual(productDetails);
    updateRequest.flush({ data: { isSuccess: true } });

    service.deleteProduct(5).subscribe();
    const deleteRequest = httpTestingController.expectOne(
      'https://restaurantapi.stepacademy.ge/api/products/5',
    );
    expect(deleteRequest.request.method).toBe('DELETE');
    expect(deleteRequest.request.headers.get('Authorization')).toMatch(/^Bearer /);
    deleteRequest.flush({ data: { isSuccess: true } });
  });

  it('tracks whether an access token is present', () => {
    expect(service.isAuthenticated()).toBe(false);
    service.setAccessToken('user-access-token');
    expect(service.isAuthenticated()).toBe(true);
    service.setAccessToken(null);
    expect(service.isAuthenticated()).toBe(false);
  });

  it('persists and restores the access token for the current browser session', () => {
    service.setAccessToken('session-token');
    expect(sessionStorage.getItem('step-restaurant.access-token')).toBe('session-token');

    service.setAccessToken(null);
    expect(sessionStorage.getItem('step-restaurant.access-token')).toBeNull();
  });
});
