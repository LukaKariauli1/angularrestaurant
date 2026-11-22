import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Api, getApiErrorMessage, unwrapApiResponse } from '../../../../core/services/api';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  private readonly formBuilder = inject(FormBuilder);
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  readonly message = signal('');
  readonly errorMessage = signal('');
  readonly isSubmitting = signal(false);
  readonly form = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  onSubmit(): void {
    this.form.markAllAsTouched();
    this.message.set('');
    this.errorMessage.set('');
    if (this.form.invalid || this.isSubmitting()) {
      return;
    }

    this.isSubmitting.set(true);
    this.api.login(this.form.getRawValue()).subscribe({
      next: (result) => {
        this.isSubmitting.set(false);
        const response = unwrapApiResponse(result);
        if (typeof response.isVerified !== 'boolean') {
          this.api.setAccessToken(null);
          this.errorMessage.set('The API returned an invalid login response.');
          return;
        }

        if (!response.isVerified) {
          this.api.setAccessToken(null);
          this.message.set('Please verify your email before signing in.');
          return;
        }

        if (!response.accessToken) {
          this.errorMessage.set('The API did not return an access token.');
          return;
        }

        this.api.setAccessToken(response.accessToken);
        this.message.set('You are signed in.');
        void this.router.navigateByUrl('/dashboard');
      },
      error: (error: unknown) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(getApiErrorMessage(error, 'Unable to sign in. Please try again.'));
      },
    });
  }
}
