/*
 * Backend Supabase:
 *  - Tabla `pocopescas_users`: una fila por usuario con todos sus datos en JSON (jsonb).
 *  - Bucket público `photos`: una imagen JPEG por foto (<id>.jpg).
 * Requiere sesión de Supabase Auth: cada usuario solo puede escribir su fila y sus fotos.
 * Ver supabase/setup.sql para crear la tabla, el bucket y los permisos.
 */
import { UserData } from '../models';
import { DataBackend, RemoteUser } from './data-backend';
import { supabaseClient } from './supabase-client';

const TABLE = 'pocopescas_users';
const BUCKET = 'photos';

export class SupabaseBackend extends DataBackend {
  readonly kind = 'cloud' as const;
  readonly label = 'Sincronizado en la nube';
  constructor(private url: string) { super(); }
  private sb = supabaseClient;

  async loadUser(username: string): Promise<UserData | null> {
    const { data, error } = await (await this.sb()).from(TABLE).select('data').eq('username', username).maybeSingle();
    if (error) throw new Error(error.message);
    return (data?.data as UserData) ?? null;
  }

  async saveUser(user: { username: string; name: string; avatar: string }, data: UserData) {
    const { error } = await (await this.sb()).from(TABLE).upsert({
      username: user.username, name: user.name, avatar: user.avatar, data, updated_at: data.updatedAt || new Date().toISOString()
    });
    if (error) throw new Error(error.message);
  }

  async listUsers(): Promise<RemoteUser[]> {
    const { data, error } = await (await this.sb()).from(TABLE).select('username,name,avatar,data,updated_at');
    if (error) throw new Error(error.message);
    return (data || []).map(r => ({ username: r.username, name: r.name, avatar: r.avatar || '🎣', data: r.data as UserData, updatedAt: r.updated_at }));
  }

  async putPhoto(id: string, dataURL: string) {
    const blob = await (await fetch(dataURL)).blob();
    const { error } = await (await this.sb()).storage.from(BUCKET).upload(`${id}.jpg`, blob, { contentType: 'image/jpeg', upsert: true });
    if (error) throw new Error(error.message);
  }

  photoUrl(id: string) {
    return `${this.url.replace(/\/$/, '')}/storage/v1/object/public/${BUCKET}/${encodeURIComponent(id)}.jpg`;
  }

  async deletePhoto(id: string) {
    await (await this.sb()).storage.from(BUCKET).remove([`${id}.jpg`]);
  }
}
