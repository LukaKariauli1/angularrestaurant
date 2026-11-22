import { Component, computed, effect, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  Api,
  EditUserRequest,
  getApiErrorMessage,
  unwrapApiResponse,
} from '../../../core/services/api';
import { ProductManagement } from '../product-management/product-management';

@Component({
  imports: [ProductManagement, ReactiveFormsModule],
  selector: 'app-dashboard',
  styleUrl: './dashboard.css',
  templateUrl: './dashboard.html',
})
export class Dashboard {
  private readonly api = inject(Api);
  private readonly formBuilder = inject(FormBuilder);
  readonly saveMessage = signal('');
  readonly errorMessage = signal('');
  readonly isSaving = signal(false);
  readonly form = this.formBuilder.nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(80)]],
    lastName: ['', [Validators.required, Validators.maxLength(80)]],
    phoneNumber: [''],
    address: [''],
    age: this.formBuilder.control<number | null>(null, [Validators.min(1), Validators.max(120)]),
  });

  readonly profile = rxResource({
    stream: () => this.api.getProfile(),
  });

  readonly user = computed(() => {
    const response = this.profile.value();
    return response ? unwrapApiResponse(response) : undefined;
  });
  readonly profileError = computed(() => {
    const error = this.profile.error();
    return error ? getApiErrorMessage(error, 'Unable to load your profile.') : '';
  });
  constructor() {
    effect(() => {
      const account = this.user();
      if (account && this.form.pristine) {
        this.form.patchValue({
          firstName: account.firstName ?? '',
          lastName: account.lastName ?? '',
          phoneNumber: account.phoneNumber ?? '',
          address: account.address ?? '',
          age: account.age,
        });
      }
    });
  }

  saveProfile(): void {
    this.form.markAllAsTouched();
    this.saveMessage.set('');
    this.errorMessage.set('');
    if (this.form.invalid || this.isSaving()) {
      return;
    }

    this.isSaving.set(true);
    const details: EditUserRequest = this.form.getRawValue();
    this.api.updateProfile(details).subscribe({
      next: (result) => {
        this.isSaving.set(false);
        const response = unwrapApiResponse(result);
        if (!response.isSuccess) {
          this.errorMessage.set(
            response.error?.message ?? 'The API could not save your profile. Please try again.',
          );
          return;
        }

        this.form.markAsPristine();
        this.saveMessage.set('Your profile has been saved.');
        this.profile.reload();
      },
      error: (error: unknown) => {
        this.isSaving.set(false);
        this.errorMessage.set(getApiErrorMessage(error, 'Unable to save your profile.'));
      },
    });
  }
}
