import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { Api } from './core/services/api';
import { Dashboard } from './shared/components/dashboard/dashboard';
import { Home } from './shared/components/home/home';
import { ErrorPage } from './shared/components/error-page/error-page';
import { Contact } from './shared/components/contact/contact';
import { Menu } from './shared/components/menu/menu';
import { Auth } from './shared/components/auth/auth';
import { Login } from './shared/components/auth/login/login';
import { Register } from './shared/components/auth/register/register';
import { Recovery } from './shared/components/auth/recovery/recovery';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'menu', component: Menu },
  { path: 'contact', component: Contact },
  {
    path: 'dashboard',
    component: Dashboard,
    canActivate: [
      () => inject(Api).isAuthenticated() || inject(Router).createUrlTree(['/auth/login']),
    ],
  },
  {
    path: 'auth',
    component: Auth,
    children: [
      { path: '', redirectTo: 'login', pathMatch: 'full' },
      { path: 'login', component: Login },
      { path: 'register', component: Register },
      { path: 'recovery', component: Recovery },
    ],
  },
  { path: '**', component: ErrorPage },
];
