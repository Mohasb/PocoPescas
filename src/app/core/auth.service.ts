/*
 * Estado de autenticación con signals. Delega en un AuthProvider
 * (local o Supabase). El usuario "demo" de users.json funciona siempre,
 * en ambos modos, y sus datos nunca se suben a la nube.
 */
import { Injectable, computed, inject, signal } from '@angular/core';
import { AuthProvider, RegisterRequest, RegisterResult } from './auth/auth-provider';
import { clearLocalSession, demoLogin, readLocalSession, saveLocalSession } from './auth/local-auth';
import { PublicUser } from './models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private provider = inject(AuthProvider);
  private readonly _user = signal<PublicUser | null>(null);
  readonly user = this._user.asReadonly();
  readonly isLoggedIn = computed(() => !!this._user());
  readonly mode = this.provider.mode;
  readonly needsEmail = this.provider.needsEmail;

  /** Se ejecuta al arrancar la app (provideAppInitializer) */
  async init() {
    try {
      const local = readLocalSession();
      if (local === 'demo' && this.provider.mode === 'cloud') { this._user.set(demoLogin('demo', 'demo')); return; }
      this._user.set(await this.provider.restore());
    } catch { this._user.set(null); }
  }

  async login(identifier: string, password: string, remember: boolean): Promise<PublicUser> {
    // Demo siempre disponible (en modo nube se queda solo en el dispositivo)
    const demo = this.provider.mode === 'cloud' ? demoLogin(identifier, password) : null;
    if (demo) { saveLocalSession(demo.username, remember); this._user.set(demo); return demo; }
    const u = await this.provider.login(identifier, password, remember);
    this._user.set(u);
    return u;
  }

  async register(r: RegisterRequest): Promise<RegisterResult> {
    const res = await this.provider.register(r);
    if (res.user) this._user.set(res.user);
    return res;
  }

  isUsernameFree(username: string) { return this.provider.isUsernameFree(username); }

  async logout() {
    const wasDemo = this._user()?.demo;
    clearLocalSession();
    if (!wasDemo || this.provider.mode === 'local') await this.provider.logout().catch(() => undefined);
    this._user.set(null);
  }
}
