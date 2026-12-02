/*
 * Comunidad: datos de TODOS los pescadores (desde el backend).
 * Se refresca al entrar, periódicamente y bajo demanda. Tus propios datos se
 * toman siempre del store (en vivo), no de la copia remota.
 */
import { Injectable, computed, inject, resource, signal } from '@angular/core';
import { APP_CONFIG } from '../config';
import { AuthService } from './auth.service';
import { DataBackend, RemoteUser } from './backend/data-backend';
import { Session } from './models';
import { StoreService } from './store.service';

export interface FeedItem { user: Pick<RemoteUser, 'username' | 'name' | 'avatar'>; session: Session; mine: boolean; }

@Injectable({ providedIn: 'root' })
export class CommunityService {
  private backend = inject(DataBackend);
  private auth = inject(AuthService);
  private store = inject(StoreService);
  private tick = signal(0);
  private timer: ReturnType<typeof setInterval> | null = null;

  readonly kind = this.backend.kind;
  readonly label = this.backend.label;

  readonly remoteUsers = resource({
    params: () => ({ t: this.tick(), me: this.auth.user()?.username, demo: !!this.auth.user()?.demo }),
    // El usuario demo es un entorno de pruebas aislado: no lee la nube (no tiene sesión en Supabase)
    loader: ({ params }) => (params.me && !(params.demo && this.backend.kind === 'cloud') ? this.backend.listUsers() : Promise.resolve([]))
  });

  /** Todos los usuarios: yo (en vivo) + los demás */
  readonly users = computed<RemoteUser[]>(() => {
    const me = this.auth.user();
    if (!me) return [];
    const others = (this.remoteUsers.hasValue() ? this.remoteUsers.value() : []).filter(u => u.username !== me.username && u.data);
    const mine: RemoteUser = { username: me.username, name: me.name, avatar: me.avatar || '🎣', data: this.store.data(), updatedAt: this.store.data().updatedAt || '' };
    return [mine, ...others];
  });
  readonly others = computed(() => this.users().slice(1));

  /** Muro con las sesiones de todos, de más reciente a más antigua */
  readonly feed = computed<FeedItem[]>(() => {
    const me = this.auth.user()?.username;
    return this.users()
      .flatMap(u => (u.data.sessions || []).map(session => ({ user: { username: u.username, name: u.name, avatar: u.avatar }, session, mine: u.username === me })))
      .sort((a, b) => (b.session.date + (b.session.start || '')).localeCompare(a.session.date + (a.session.start || '')));
  });

  constructor() {
    this.timer = setInterval(() => { if (document.visibilityState === 'visible') this.refresh(); }, APP_CONFIG.communityRefreshMs);
  }

  refresh() { this.tick.update(v => v + 1); }

  user(username: string) { return this.users().find(u => u.username === username) ?? null; }
  session(username: string, id: string) { return this.user(username)?.data.sessions.find(s => s.id === id) ?? null; }
}
