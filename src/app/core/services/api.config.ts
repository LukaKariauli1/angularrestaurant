import { InjectionToken } from '@angular/core';

export interface ApiConfig {
  baseUrl: string;
  stepKey: string;
}

export const API_CONFIG = new InjectionToken<ApiConfig>('API_CONFIG', {
  providedIn: 'root',
  factory: () => ({
    baseUrl: 'https://restaurantapi.stepacademy.ge',
    stepKey: '4c12dc2b-a0e8-4e2d-892e-97dc86986ac2',
  }),
});
