/* Backend local: cada dispositivo guarda sus propios datos (sin servidor) */
import { allLocalUsers } from '../auth/local-auth';
import { UserData } from '../models';
import { DataBackend, RemoteUser } from './data-backend';

export const LOCAL_KEY = (u: string) => 'pocopescas:data:' + u;

export function readLocal(username: string): UserData | null {
  try {
    const raw = localStorage.getItem(LOCAL_KEY(username));
    return raw ? (JSON.parse(raw) as UserData) : null;
  } catch { return null; }
}

export class LocalBackend extends DataBackend {
  readonly kind = 'local' as const;
  readonly label = 'Solo en este dispositivo';

  async loadUser(username: string) { return readLocal(username); }

  async saveUser(user: { username: string }, data: UserData) {
    localStorage.setItem(LOCAL_KEY(user.username), JSON.stringify(data));
  }

  /** En local, la "comunidad" son los usuarios que han usado este dispositivo */
  async listUsers(): Promise<RemoteUser[]> {
    return allLocalUsers().flatMap(u => {
      const data = readLocal(u.username);
      return data ? [{ username: u.username, name: u.name, avatar: u.avatar || '🎣', data, updatedAt: data.updatedAt || '' }] : [];
    });
  }

  async putPhoto() { /* las fotos ya están en IndexedDB */ }
  photoUrl() { return null; }
  async deletePhoto() { /* nada */ }
}
