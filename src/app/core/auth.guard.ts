import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { CompetitionService } from './competition.service';
import { withDemoData } from './seed';
import { StoreService } from './store.service';

/**
 * Protege las rutas privadas y carga los datos del usuario (local + nube).
 * Al usuario "demo" se le cargan datos de ejemplo (que no se suben a la nube).
 */
export const authGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const store = inject(StoreService);
  const comp = inject(CompetitionService);
  if (!auth.isLoggedIn()) return router.createUrlTree(['/login']);
  const first = await store.ensureLoaded();
  if (first && auth.user()?.demo && !store.data().seeded) {
    store.replace(withDemoData);
    comp.loadExampleRivals();
  }
  return true;
};

export const loginGuard: CanActivateFn = () => (inject(AuthService).isLoggedIn() ? inject(Router).createUrlTree(['/inicio']) : true);
