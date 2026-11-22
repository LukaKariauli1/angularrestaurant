import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { Api } from '../../../../core/services/api';
import { Login } from './login';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        {
          provide: Api,
          useValue: {
            login: () =>
              of({
                data: { accessToken: 'access', refreshToken: 'refresh', isVerified: true },
                meta: {},
              }),
            setAccessToken: () => {},
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('validates fields and signs in with valid credentials', () => {
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    component.onSubmit();
    expect(component.form.invalid).toBe(true);
    expect(component.message()).toBe('');

    component.form.setValue({ email: 'person@example.com', password: 'password123' });
    component.onSubmit();
    expect(component.form.valid).toBe(true);
    expect(component.message()).toBe('You are signed in.');
  });

  it('only shows the verification message when the API explicitly marks the account unverified', () => {
    const api = TestBed.inject(Api);
    vi.spyOn(api, 'login').mockReturnValue(
      of({ accessToken: null, refreshToken: null, isVerified: false }),
    );
    component.form.setValue({ email: 'person@example.com', password: 'password123' });

    component.onSubmit();

    expect(component.message()).toBe('Please verify your email before signing in.');
  });
});
