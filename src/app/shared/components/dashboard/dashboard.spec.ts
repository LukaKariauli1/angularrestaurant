import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Api } from '../../../core/services/api';
import { Dashboard } from './dashboard';

describe('Dashboard', () => {
  let fixture: ComponentFixture<Dashboard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        {
          provide: Api,
          useValue: {
            getProfile: () =>
              of({
                data: {
                  id: 1,
                  firstName: 'Taylor',
                  lastName: 'Example',
                  email: 'person@example.com',
                  phoneNumber: '+995555000000',
                  picture: null,
                  address: 'Tbilisi',
                  age: 30,
                },
              }),
            updateProfile: () => of({ data: { isSuccess: true } }),
            getProducts: () => of({ data: { products: [], hasMore: false } }),
            getCategories: () => of({ data: [] }),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Dashboard);
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('loads the signed-in user profile into editable fields', () => {
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('app-product-management')).toBeTruthy();
    expect(element.querySelector('#dashboard-title')?.textContent).toContain('My profile');
    expect((element.querySelector('#profile-first-name') as HTMLInputElement).value).toBe('Taylor');
    expect((element.querySelector('#profile-last-name') as HTMLInputElement).value).toBe('Example');
    expect((element.querySelector('#profile-email') as HTMLInputElement).value).toBe(
      'person@example.com',
    );
    expect((element.querySelector('#profile-address') as HTMLInputElement).value).toBe('Tbilisi');
    expect((element.querySelector('#profile-age') as HTMLInputElement).value).toBe('30');
  });

  it('saves edited profile fields and displays confirmation', () => {
    const component = fixture.componentInstance;
    const api = TestBed.inject(Api);
    const saveProfile = vi.spyOn(api, 'updateProfile');
    component.form.setValue({
      firstName: 'Taylor',
      lastName: 'Example',
      phoneNumber: '+995555111111',
      address: 'Batumi',
      age: 31,
    });

    component.saveProfile();
    fixture.detectChanges();

    expect(saveProfile).toHaveBeenCalledWith({
      firstName: 'Taylor',
      lastName: 'Example',
      phoneNumber: '+995555111111',
      address: 'Batumi',
      age: 31,
    });
    expect(component.saveMessage()).toBe('Your profile has been saved.');
    expect(fixture.nativeElement.textContent).toContain('Your profile has been saved.');
  });

  it('shows product management to signed-in dashboard users without checking their role', () => {
    expect(fixture.nativeElement.querySelector('app-product-management')).toBeTruthy();
  });
});
