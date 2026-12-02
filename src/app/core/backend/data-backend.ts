/*
 * Contrato de la capa de datos ("repository pattern").
 *
 * La app solo habla con esta clase abstracta. Hoy hay dos implementaciones:
 *   - LocalBackend:    localStorage + IndexedDB (sin servidor, por dispositivo)
 *   - SupabaseBackend: base de datos + almacenamiento de fotos compartidos
 * Para un backend propio en el futuro (API REST, Firebase…) basta con crear
 * otra clase que extienda DataBackend y registrarla en app.config.ts.
 */
import { UserData } from '../models';

export interface RemoteUser {
  username: string;
  name: string;
  avatar: string;
  data: UserData;
  updatedAt: string;
}

export abstract class DataBackend {
  /** 'local' = solo este dispositivo · 'cloud' = compartido */
  abstract readonly kind: 'local' | 'cloud';
  abstract readonly label: string;

  /** Datos de un usuario (null si aún no existen) */
  abstract loadUser(username: string): Promise<UserData | null>;
  /** Guarda (crea o sustituye) los datos de un usuario */
  abstract saveUser(user: { username: string; name: string; avatar: string }, data: UserData): Promise<void>;
  /** Todos los usuarios con datos (comunidad y competición) */
  abstract listUsers(): Promise<RemoteUser[]>;

  /** Sube una foto (dataURL JPEG). Las fotos viajan aparte del JSON. */
  abstract putPhoto(id: string, dataURL: string): Promise<void>;
  /** URL pública de una foto, o null si este backend no guarda fotos */
  abstract photoUrl(id: string): string | null;
  abstract deletePhoto(id: string): Promise<void>;
}
