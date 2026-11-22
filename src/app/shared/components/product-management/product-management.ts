import { CurrencyPipe, DOCUMENT } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  Api,
  CreateProductRequest,
  Product,
  getApiErrorMessage,
  unwrapApiResponse,
} from '../../../core/services/api';

@Component({
  imports: [CurrencyPipe, FormsModule, ReactiveFormsModule],
  selector: 'app-product-management',
  styleUrl: './product-management.css',
  templateUrl: './product-management.html',
})
export class ProductManagement {
  private readonly api = inject(Api);
  private readonly document = inject(DOCUMENT);
  private readonly formBuilder = inject(FormBuilder);
  readonly editingProductId = signal<number | null>(null);
  readonly isSaving = signal(false);
  readonly deletingProductId = signal<number | null>(null);
  readonly isLoadingDetails = signal(false);
  readonly message = signal('');
  readonly error = signal('');

  readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    description: ['', [Validators.required, Validators.maxLength(1000)]],
    price: this.formBuilder.control<number | null>(null, [
      Validators.required,
      Validators.min(0.01),
    ]),
    vegetarian: false,
    spiciness: [0, [Validators.required, Validators.min(0)]],
    image: '',
    method: '',
    ingredients: '',
    categoryId: this.formBuilder.control<number | null>(null, Validators.required),
  });

  readonly products = rxResource({
    stream: () => this.api.getProducts(),
  });

  readonly productList = computed(() => {
    const response = this.products.value();
    return response ? (unwrapApiResponse(response).products ?? []) : [];
  });

  readonly categories = rxResource({
    stream: () => this.api.getCategories(),
  });

  readonly categoryList = computed(() => {
    const response = this.categories.value();
    return response ? unwrapApiResponse(response) : [];
  });

  saveProduct(): void {
    this.form.markAllAsTouched();
    this.message.set('');
    this.error.set('');

    const values = this.form.getRawValue();
    if (
      this.form.invalid ||
      this.isSaving() ||
      values.price === null ||
      values.categoryId === null
    ) {
      return;
    }

    const details: CreateProductRequest = {
      name: values.name.trim(),
      description: values.description.trim(),
      vegetarian: values.vegetarian,
      spiciness: values.spiciness,
      price: values.price,
      image: values.image.trim() || null,
      method: values.method.trim() || null,
      ingredients: values.ingredients
        .split(',')
        .map((ingredient) => ingredient.trim())
        .filter(Boolean),
      categoryId: values.categoryId,
    };

    this.isSaving.set(true);
    const editingId = this.editingProductId();
    if (editingId === null) {
      this.api.createProduct(details).subscribe({
        next: () => this.handleSaveSuccess('Product created.'),
        error: (error: unknown) => this.handleSaveError(error),
      });
      return;
    }

    this.api.updateProduct(editingId, details).subscribe({
      next: (response) => {
        this.isSaving.set(false);
        const result = unwrapApiResponse(response);
        if (!result.isSuccess) {
          this.error.set(result.error?.message || 'Unable to save product changes.');
          return;
        }

        this.handleSaveSuccess('Product updated.');
      },
      error: (error: unknown) => this.handleSaveError(error),
    });
  }

  editProduct(product: Product): void {
    this.message.set('');
    this.error.set('');
    this.isLoadingDetails.set(true);
    this.api.getProduct(product.id).subscribe({
      next: (response) => {
        const details = unwrapApiResponse(response);
        this.editingProductId.set(details.id);
        this.form.setValue({
          name: details.name ?? '',
          description: details.description ?? '',
          price: details.price,
          vegetarian: details.vegetarian,
          spiciness: details.spiciness,
          image: details.image ?? '',
          method: details.method ?? '',
          ingredients: details.ingredients?.join(', ') ?? '',
          categoryId: details.categoryId,
        });
        this.isLoadingDetails.set(false);
      },
      error: (error: unknown) => {
        this.isLoadingDetails.set(false);
        this.error.set(getApiErrorMessage(error, 'Unable to load this product.'));
      },
    });
  }

  deleteProduct(product: Product): void {
    const confirmed = this.document.defaultView?.confirm(
      `Delete ${product.name ?? 'this product'}? This cannot be undone.`,
    );
    if (!confirmed || this.deletingProductId() !== null) {
      return;
    }

    this.message.set('');
    this.error.set('');
    this.deletingProductId.set(product.id);
    this.api.deleteProduct(product.id).subscribe({
      next: (response) => {
        this.deletingProductId.set(null);
        const result = unwrapApiResponse(response);
        if (!result.isSuccess) {
          this.error.set(result.error?.message || 'Unable to delete this product.');
          return;
        }

        this.message.set('Product deleted.');
        this.products.reload();
      },
      error: (error: unknown) => {
        this.deletingProductId.set(null);
        this.error.set(getApiErrorMessage(error, 'Unable to delete this product.'));
      },
    });
  }

  cancelEdit(): void {
    this.resetForm();
    this.error.set('');
    this.message.set('');
  }

  private resetForm(): void {
    this.editingProductId.set(null);
    this.form.reset({
      name: '',
      description: '',
      price: null,
      vegetarian: false,
      spiciness: 0,
      image: '',
      method: '',
      ingredients: '',
      categoryId: null,
    });
  }

  private handleSaveSuccess(message: string): void {
    this.isSaving.set(false);
    this.message.set(message);
    this.resetForm();
    this.products.reload();
  }

  private handleSaveError(error: unknown): void {
    this.isSaving.set(false);
    this.error.set(getApiErrorMessage(error, 'Unable to save this product.'));
  }
}
