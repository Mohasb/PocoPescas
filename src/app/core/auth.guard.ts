import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AdminService } from './admin.service';
import { AuthService } from './auth.service';
import { CompetitionService } from './competition.service';
import { withDemoData } from './seed';
import { StoreService } from './store.service';

/**
 * Carga los datos de quien esté usando la app: el usuario con sesión o el
 * invitado (sin cuenta, datos solo en este dispositivo). Nunca bloquea.
 * Al usuario "demo" se le cargan datos de ejemplo (que no se suben a la nube).
 */
export const sessionGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const store = inject(StoreService);
  const comp = inject(CompetitionService);
  const first = await store.ensureLoaded();
  if (first && auth.user()?.demo && !store.data().seeded) {
    store.replace(withDemoData);
    comp.loadExampleRivals();
  }
  return true;
};

/** Motivos que se muestran en el login cuando una sección necesita cuenta */
const REASONS: [RegExp, string][] = [
  [/^\/(nueva|sesion)/, 'registrar tus sesiones y capturas'],
  [/^\/diario/, 'tener tu diario de pesca'],
  [/^\/comunidad/, 'ver lo que pescan los demás'],
  [/^\/competicion/, 'competir con tus amigos'],
  [/^\/estadisticas/, 'ver tus estadísticas y patrones'],
  [/^\/equipo/, 'guardar tu material'],
  [/^\/perfil/, 'tener tu perfil']
];

/** Rutas que necesitan cuenta: si no hay sesión, al login (y luego de vuelta aquí) */
export const userGuard: CanActivateFn = (_route, state) => {
  if (inject(AuthService).isLoggedIn()) return true;
  const motivo = REASONS.find(([re]) => re.test(state.url))?.[1] ?? '';
  return inject(Router).createUrlTree(['/login'], { queryParams: { redirect: state.url, motivo } });
};

/** Solo administradores (el servidor lo vuelve a comprobar en cada acción) */
export const adminGuard: CanActivateFn = async () => {
  const router = inject(Router);
  return (await inject(AdminService).checkAdmin()) ? true : router.createUrlTree(['/inicio']);
};

export const loginGuard: CanActivateFn = () => (inject(AuthService).isLoggedIn() ? inject(Router).createUrlTree(['/inicio']) : true);
