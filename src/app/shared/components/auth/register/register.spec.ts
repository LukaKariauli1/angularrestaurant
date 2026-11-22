import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Api } from '../../../../core/services/api';
import { Register } from './register';

describe('Register', () => {
  let component: Register;
  let fixture: ComponentFixture<Register>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Register],
      providers: [
        provideRouter([]),
        { provide: Api, useValue: { register: () => of({ token: null }) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Register);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('requires matching passwords', () => {
    component.form.setValue({
      firstName: 'Taylor',
      lastName: 'Example',
      email: 'person@example.com',
      password: 'password123',
      confirmPassword: 'different123',
    });

    expect(component.form.hasError('passwordMismatch')).toBe(true);
    component.form.controls.confirmPassword.setValue('password123');
    expect(component.form.valid).toBe(true);
  });
});
