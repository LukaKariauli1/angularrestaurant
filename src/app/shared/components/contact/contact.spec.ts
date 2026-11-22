import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Contact } from './contact';

describe('Contact', () => {
  let fixture: ComponentFixture<Contact>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Contact],
    }).compileComponents();

    fixture = TestBed.createComponent(Contact);
    await fixture.whenStable();
  });

  it('shows the restaurant and owner contact details', () => {
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('StepRestaurant');
    expect(element.textContent).toContain('Luka Kariauli');
    expect(element.querySelector('a[href="tel:+995555332979"]')?.textContent).toBe(
      '+995 555 33 29 79',
    );
    expect(element.querySelector('a[href="mailto:lukakariauli0@gmail.com"]')?.textContent).toBe(
      'lukakariauli0@gmail.com',
    );
  });

  it('validates a customer message and prepares an email addressed to the restaurant', () => {
    const component = fixture.componentInstance;

    component.onSubmit();
    expect(component.form.invalid).toBe(true);
    expect(component.emailLink()).toBe('');

    component.form.setValue({
      name: 'Taylor Example',
      email: 'taylor@example.com',
      message: 'I would like to ask about a reservation.',
    });
    component.onSubmit();
    fixture.detectChanges();

    expect(component.form.valid).toBe(true);
    expect(component.emailLink()).toContain('mailto:lukakariauli0@gmail.com');
    expect(decodeURIComponent(component.emailLink())).toContain('Taylor Example');
    expect(decodeURIComponent(component.emailLink())).toContain(
      'I would like to ask about a reservation.',
    );
    expect(fixture.nativeElement.querySelector('.email-action')?.textContent).toContain(
      'Open email app',
    );
  });

  it('shakes the email field when its format is invalid', () => {
    const component = fixture.componentInstance;
    const email = component.form.controls.email;
    email.setValue('not-an-email');
    email.markAsTouched();
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('#contact-email') as HTMLInputElement;
    expect(input.classList.contains('invalid-email-format')).toBe(true);

    email.setValue('valid@example.com');
    fixture.detectChanges();
    expect(input.classList.contains('invalid-email-format')).toBe(false);
  });
});
