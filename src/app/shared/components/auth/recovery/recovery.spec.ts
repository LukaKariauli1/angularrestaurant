import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Api } from '../../../../core/services/api';
import { Recovery } from './recovery';

describe('Recovery', () => {
  let component: Recovery;
  let fixture: ComponentFixture<Recovery>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Recovery],
      providers: [
        provideRouter([]),
        { provide: Api, useValue: { forgotPassword: () => of('sent') } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Recovery);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('requires a valid email address before requesting a reset link', () => {
    component.onSubmit();
    expect(component.form.invalid).toBe(true);
    expect(component.message()).toBe('');

    component.form.controls.email.setValue('person@example.com');
    component.onSubmit();
    expect(component.form.valid).toBe(true);
    expect(component.message()).toContain('reset instructions have been sent');
  });
});
