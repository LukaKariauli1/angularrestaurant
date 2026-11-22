import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { DOCUMENT } from '@angular/common';
import { inject, Service, signal } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { API_CONFIG } from './api.config';

export interface Product {
  id: number;
  name: string | null;
  description: string | null;
  price: number;
  image: string | null;
  vegetarian?: boolean;
  spiciness?: number;
  method?: string | null;
  ingredients?: string[] | null;
  categoryId?: number;
  canDelete?: boolean;
}

export interface ProductDetails extends Product {
  vegetarian: boolean;
  spiciness: number;
  method: string | null;
  ingredients: string[] | null;
  categoryId: number;
}

export interface CreateProductRequest {
  name: string;
  description: string;
  vegetarian: boolean;
  spiciness: number;
  price: number;
  image: string | null;
  method: string | null;
  ingredients: string[];
  categoryId: number;
}

export type UpdateProductRequest = CreateProductRequest;

export interface UserResponse {
  id: number;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  role: string | null;
}

export interface ProductPage {
  products: Product[] | null;
  hasMore: boolean;
}

export interface ApiResponse<T> {
  data: T;
  meta?: Record<string, unknown>;
}

export type ApiResult<T> = T | ApiResponse<T>;

export interface Category {
  id: number;
  name: string | null;
  canDelete: boolean;
}

export interface ProductFilters {
  query?: string;
  categoryId?: number | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string | null;
  refreshToken: string | null;
  isVerified: boolean;
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface RegisterResponse {
  token: string | null;
}

export interface UserProfile {
  id: number;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phoneNumber: string | null;
  picture: string | null;
  address: string | null;
  age: number | null;
}

export interface EditUserRequest {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  address: string;
  age: number | null;
}

export interface OperationResult {
  isSuccess: boolean;
  error?: { message?: string | null } | null;
}

export interface CartItemResponse {
  id: number;
  quantity: number;
  product: Product;
}

export interface CartResponse {
  totalItems: number;
  totalPrice: number;
  items: CartItemResponse[] | null;
}

@Service()
export class Api {
  private readonly http = inject(HttpClient);
  private readonly config = inject(API_CONFIG);
  private readonly storage = inject(DOCUMENT).defaultView?.sessionStorage;
  private readonly accessTokenKey = 'step-restaurant.access-token';
  private accessToken = this.storage?.getItem(this.accessTokenKey) ?? null;
  readonly isAuthenticated = signal(Boolean(this.accessToken));

  getProducts(filters: ProductFilters = {}): Observable<ApiResult<ProductPage>> {
    const query = filters.query?.trim();
    const categoryId = filters.categoryId;
    const isFiltered = Boolean(query) || (categoryId !== null && categoryId !== undefined);
    let params = new HttpParams();

    if (query) {
      params = params.set('Query', query);
    }
    if (categoryId !== null && categoryId !== undefined) {
      params = params.set('CategoryId', categoryId);
    }

    return this.withStepKey((headers) =>
      this.http.get<ApiResult<ProductPage>>(
        `${this.config.baseUrl}/api/products${isFiltered ? '/filter' : ''}`,
        {
          headers,
          params,
        },
      ),
    );
  }

  getProduct(id: number): Observable<ApiResult<ProductDetails>> {
    return this.withStepKey((headers) =>
      this.http.get<ApiResult<ProductDetails>>(`${this.config.baseUrl}/api/products/${id}`, {
        headers,
      }),
    );
  }

  createProduct(details: CreateProductRequest): Observable<ApiResult<Product>> {
    return this.withAccessToken((headers) =>
      this.http.post<ApiResult<Product>>(`${this.config.baseUrl}/api/products`, details, {
        headers,
      }),
    );
  }

  updateProduct(id: number, details: UpdateProductRequest): Observable<ApiResult<OperationResult>> {
    return this.withAccessToken((headers) =>
      this.http.put<ApiResult<OperationResult>>(
        `${this.config.baseUrl}/api/products/${id}`,
        details,
        { headers },
      ),
    );
  }

  deleteProduct(id: number): Observable<ApiResult<OperationResult>> {
    return this.withAccessToken((headers) =>
      this.http.delete<ApiResult<OperationResult>>(`${this.config.baseUrl}/api/products/${id}`, {
        headers,
      }),
    );
  }

  getCategories(): Observable<ApiResult<Category[]>> {
    return this.withStepKey((headers) =>
      this.http.get<ApiResult<Category[]>>(`${this.config.baseUrl}/api/categories`, { headers }),
    );
  }

  getImageUrl(image: string): string {
    return new URL(image, `${this.config.baseUrl}/`).toString();
  }

  login(credentials: LoginRequest): Observable<ApiResult<LoginResponse>> {
    return this.withStepKey((headers) =>
      this.http.post<ApiResult<LoginResponse>>(
        `${this.config.baseUrl}/api/auth/login`,
        credentials,
        {
          headers,
        },
      ),
    );
  }

  register(details: RegisterRequest): Observable<RegisterResponse> {
    return this.withStepKey((headers) =>
      this.http.post<RegisterResponse>(`${this.config.baseUrl}/api/auth/register`, details, {
        headers,
      }),
    );
  }

  forgotPassword(email: string): Observable<string> {
    const encodedEmail = encodeURIComponent(email);
    return this.withStepKey((headers) =>
      this.http.post(`${this.config.baseUrl}/api/auth/forgot-password/${encodedEmail}`, null, {
        headers,
        responseType: 'text',
      }),
    );
  }

  getProfile(): Observable<ApiResult<UserProfile>> {
    return this.withStepKey((headers) => {
      if (!this.accessToken) {
        return throwError(() => new Error('You must sign in to view your profile.'));
      }

      return this.http.get<ApiResult<UserProfile>>(`${this.config.baseUrl}/api/users/profile`, {
        headers: headers.set('Authorization', `Bearer ${this.accessToken}`),
      });
    });
  }

  getCurrentUser(): Observable<ApiResult<UserResponse>> {
    return this.withAccessToken((headers) =>
      this.http.get<ApiResult<UserResponse>>(`${this.config.baseUrl}/api/users/me`, { headers }),
    );
  }

  updateProfile(details: EditUserRequest): Observable<ApiResult<OperationResult>> {
    return this.withStepKey((headers) => {
      if (!this.accessToken) {
        return throwError(() => new Error('You must sign in to update your profile.'));
      }

      return this.http.put<ApiResult<OperationResult>>(
        `${this.config.baseUrl}/api/users/edit`,
        details,
        { headers: headers.set('Authorization', `Bearer ${this.accessToken}`) },
      );
    });
  }

  getCart(): Observable<ApiResult<CartResponse>> {
    return this.withAccessToken((headers) =>
      this.http.get<ApiResult<CartResponse>>(`${this.config.baseUrl}/api/cart`, { headers }),
    );
  }

  addToCart(productId: number, quantity: number): Observable<ApiResult<OperationResult>> {
    return this.withAccessToken((headers) =>
      this.http.post<ApiResult<OperationResult>>(
        `${this.config.baseUrl}/api/cart/add-to-cart`,
        { productId, quantity },
        { headers },
      ),
    );
  }

  updateCartQuantity(itemId: number, quantity: number): Observable<ApiResult<OperationResult>> {
    return this.withAccessToken((headers) =>
      this.http.put<ApiResult<OperationResult>>(
        `${this.config.baseUrl}/api/cart/edit-quantity`,
        { itemId, quantity },
        { headers },
      ),
    );
  }

  removeFromCart(itemId: number): Observable<ApiResult<OperationResult>> {
    return this.withAccessToken((headers) =>
      this.http.delete<ApiResult<OperationResult>>(
        `${this.config.baseUrl}/api/cart/remove-from-cart/${itemId}`,
        { headers },
      ),
    );
  }

  checkout(): Observable<ApiResult<OperationResult>> {
    return this.withAccessToken((headers) =>
      this.http.post<ApiResult<OperationResult>>(`${this.config.baseUrl}/api/cart/checkout`, null, {
        headers,
      }),
    );
  }

  setAccessToken(token: string | null): void {
    this.accessToken = token;
    this.isAuthenticated.set(Boolean(token));

    if (token) {
      this.storage?.setItem(this.accessTokenKey, token);
    } else {
      this.storage?.removeItem(this.accessTokenKey);
    }
  }

  getAccessToken(): string | null {
    return this.accessToken;
  }

  private withStepKey<T>(request: (headers: HttpHeaders) => Observable<T>): Observable<T> {
    const stepKey = this.config.stepKey.trim();
    if (!stepKey) {
      return throwError(() => new Error('Configure the public X-STEP-KEY in API_CONFIG.'));
    }

    return request(new HttpHeaders({ 'X-STEP-KEY': stepKey }));
  }

  private withAccessToken<T>(request: (headers: HttpHeaders) => Observable<T>): Observable<T> {
    return this.withStepKey((headers) => {
      if (!this.accessToken) {
        return throwError(() => new Error('You must sign in to access your cart.'));
      }

      return request(headers.set('Authorization', `Bearer ${this.accessToken}`));
    });
  }
}

export function unwrapApiResponse<T>(response: ApiResult<T>): T {
  if (typeof response === 'object' && response !== null && 'data' in response) {
    return response.data;
  }

  return response;
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof HttpErrorResponse)) {
    return error instanceof Error ? error.message : fallback;
  }

  const body: unknown = error.error;
  if (typeof body === 'string' && body.trim()) {
    return body;
  }

  if (body && typeof body === 'object') {
    const details = body as Record<string, unknown>;
    for (const key of ['detail', 'title', 'message']) {
      const message = details[key];
      if (typeof message === 'string' && message.trim()) {
        return message;
      }
    }
  }

  return error.message || fallback;
}
