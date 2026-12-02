/*
 * Autenticación local (sin nube): usuarios de users.json + cuentas registradas
 * en este dispositivo (contraseña guardada como hash SHA-256).
 */
import USERS from '../../data/users.json';
import { PublicUser, User } from '../models';
import { AuthProvider, RegisterRequest, RegisterResult, sha256 } from './auth-provider';

const SESSION_KEY = 'pocopescas:session';
const REGISTERED_KEY = 'pocopescas:users';

interface LocalAccount extends PublicUser { passHash: string; created: string; }

export const builtInUsers = () => USERS as User[];
export function registeredUsers(): LocalAccount[] {
  try { return JSON.parse(localStorage.getItem(REGISTERED_KEY) || '[]'); } catch { return []; }
}
/** Todos los usuarios conocidos en este dispositivo (para la comunidad en modo local) */
export function allLocalUsers(): PublicUser[] {
  return [
    ...builtInUsers().map(u => ({ username: u.username, name: u.name, avatar: u.avatar || '🎣', demo: !!u.demo })),
    ...registeredUsers().map(u => ({ username: u.username, name: u.name, avatar: u.avatar }))
  ];
}

/** Login con un usuario "demo" de users.json (funciona también con nube, sin subir nada) */
export function demoLogin(username: string, password: string): PublicUser | null {
  const u = builtInUsers().find(x => x.demo && x.username === username.trim().toLowerCase() && x.password === password);
  return u ? { username: u.username, name: u.name, avatar: u.avatar || '🐟', demo: true } : null;
}

export function saveLocalSession(username: string, remember: boolean) {
  (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify({ username, at: Date.now() }));
}
export function readLocalSession(): string | null {
  try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY) || 'null')?.username ?? null; } catch { return null; }
}
export function clearLocalSession() { localStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(SESSION_KEY); }

export class LocalAuthProvider extends AuthProvider {
  readonly mode = 'local' as const;
  readonly needsEmail = false;

  async restore() {
    const name = readLocalSession();
    return name ? allLocalUsers().find(u => u.username === name) ?? null : null;
  }

  async login(identifier: string, password: string, remember: boolean): Promise<PublicUser> {
    const id = identifier.trim().toLowerCase();
    const built = builtInUsers().find(u => u.username.toLowerCase() === id && u.password === password);
    let user: PublicUser | null = built ? { username: built.username, name: built.name, avatar: built.avatar || '🎣', demo: !!built.demo } : null;
    if (!user) {
      const acc = registeredUsers().find(u => u.username === id);
      if (acc && acc.passHash === (await sha256(password))) user = { username: acc.username, name: acc.name, avatar: acc.avatar };
    }
    if (!user) throw new Error('Usuario o contraseña incorrectos');
    saveLocalSession(user.username, remember);
    return user;
  }

  async isUsernameFree(username: string) {
    return !allLocalUsers().some(u => u.username === username.toLowerCase());
  }

  async register(r: RegisterRequest): Promise<RegisterResult> {
    if (!(await this.isUsernameFree(r.username))) throw new Error('Ese nombre de usuario ya existe');
    const acc: LocalAccount = { username: r.username.toLowerCase(), name: r.name.trim(), avatar: r.avatar, passHash: await sha256(r.password), created: new Date().toISOString() };
    localStorage.setItem(REGISTERED_KEY, JSON.stringify([...registeredUsers(), acc]));
    saveLocalSession(acc.username, true);
    return { user: { username: acc.username, name: acc.name, avatar: acc.avatar }, needsConfirmation: false };
  }

  async logout() { clearLocalSession(); }
}
