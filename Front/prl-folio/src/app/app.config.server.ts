import { mergeApplicationConfig, ApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';
import { apiBaseInterceptorServeur } from './api/api-base.interceptor';

const serverConfig: ApplicationConfig = {
  // L'intercepteur doit être déclaré AVANT provideServerRendering() (voir apiBaseInterceptorServeur).
  providers: [apiBaseInterceptorServeur, provideServerRendering(withRoutes(serverRoutes))],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
