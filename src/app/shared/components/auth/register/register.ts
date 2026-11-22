import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api, getApiErrorMessage } from '../../../../core/services/api';

const passwordsMatch: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const password = control.get('password')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;

  return password && confirmPassword && password !== confirmPassword
    ? { passwordMismatch: true }
    : null;
};

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-register',
  styleUrl: './register.css',
  templateUrl: './register.html',
})
export class Register {
  private readonly formBuilder = inject(FormBuilder);
  private readonly api = inject(Api);
  readonly message = signal('');
  readonly errorMessage = signal('');
  readonly isSubmitting = signal(false);
  readonly form = this.formBuilder.nonNullable.group(
    {
      firstName: ['', [Validators.required, Validators.maxLength(80)]],
      lastName: ['', [Validators.required, Validators.maxLength(80)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  onSubmit(): void {
    this.form.markAllAsTouched();
    this.message.set('');
    this.errorMessage.set('');
    if (this.form.invalid || this.isSubmitting()) {
      return;
    }

    const { firstName, lastName, email, password } = this.form.getRawValue();
    this.isSubmitting.set(true);
    this.api.register({ firstName, lastName, email, password }).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.message.set('Registration succeeded. Check your email for the verification code.');
      },
      error: (error: unknown) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(
          getApiErrorMessage(error, 'Unable to create your account. Please try again.'),
        );
      },
    });
  }
}
