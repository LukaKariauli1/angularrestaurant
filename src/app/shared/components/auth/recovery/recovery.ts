import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api, getApiErrorMessage } from '../../../../core/services/api';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-recovery',
  styleUrl: './recovery.css',
  templateUrl: './recovery.html',
})
export class Recovery {
  private readonly formBuilder = inject(FormBuilder);
  private readonly api = inject(Api);
  readonly message = signal('');
  readonly errorMessage = signal('');
  readonly isSubmitting = signal(false);
  readonly form = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  onSubmit(): void {
    this.form.markAllAsTouched();
    this.message.set('');
    this.errorMessage.set('');
    if (this.form.invalid || this.isSubmitting()) {
      return;
    }

    this.isSubmitting.set(true);
    this.api.forgotPassword(this.form.controls.email.value).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.message.set('If an account exists for this email, reset instructions have been sent.');
      },
      error: (error: unknown) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(
          getApiErrorMessage(error, 'Unable to request a password reset. Please try again.'),
        );
      },
    });
  }
}
