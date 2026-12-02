import { ApplicationConfig, inject, isDevMode, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { TitleStrategy, provideRouter, withComponentInputBinding, withHashLocation, withInMemoryScrolling } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { PocoTitleStrategy, routes } from './app.routes';
import { APP_CONFIG, isSupabaseConfigured } from './config';
import { AuthService } from './core/auth.service';
import { AuthProvider } from './core/auth/auth-provider';
import { LocalAuthProvider } from './core/auth/local-auth';
import { SupabaseAuthProvider } from './core/auth/supabase-auth';
import { DataBackend } from './core/backend/data-backend';
import { LocalBackend } from './core/backend/local-backend';
import { SupabaseBackend } from './core/backend/supabase-backend';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Hash routing (#/ruta): funciona en GitHub Pages sin configurar redirecciones 404
    provideRouter(routes, withHashLocation(), withComponentInputBinding(), withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    { provide: TitleStrategy, useClass: PocoTitleStrategy },

    // Capas intercambiables: Supabase si está configurado en config.ts; si no, local.
    // Para un backend propio en el futuro, basta con cambiar estas dos factorías.
    {
      provide: DataBackend,
      useFactory: () => (isSupabaseConfigured() ? new SupabaseBackend(APP_CONFIG.supabase.url) : new LocalBackend())
    },
    {
      provide: AuthProvider,
      useFactory: () => (isSupabaseConfigured() ? new SupabaseAuthProvider() : new LocalAuthProvider())
    },
    // Recupera la sesión guardada antes de arrancar el router
    provideAppInitializer(() => inject(AuthService).init()),

    provideServiceWorker('ngsw-worker.js', { enabled: !isDevMode(), registrationStrategy: 'registerWhenStable:30000' })
  ]
};
