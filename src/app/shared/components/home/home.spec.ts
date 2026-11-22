import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Home } from './home';
import { provideRouter } from '@angular/router';

describe('Home', () => {
  let fixture: ComponentFixture<Home>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Home);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('shows the restaurant introduction without a sign-in form', () => {
    expect(fixture.nativeElement.querySelector('#home-title').textContent).toContain(
      'A good meal brings us together',
    );
    expect(fixture.nativeElement.querySelector('#login-email')).toBeNull();
    expect(fixture.nativeElement.querySelector('#login-password')).toBeNull();
    expect(fixture.nativeElement.querySelector('a[href="/auth/register"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.account-prompt')?.textContent).toContain(
      'Already have an account?',
    );
    expect(
      fixture.nativeElement.querySelector('.account-prompt a[href="/auth/login"]')?.textContent,
    ).toBe('Sign in');
    expect(fixture.nativeElement.querySelector('.restaurant-gallery')).toBeNull();
    expect(fixture.nativeElement.querySelector('.menu-section')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Explore the menu');
  });
});
