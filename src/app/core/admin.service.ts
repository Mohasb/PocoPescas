/*
 * Administración (solo con Supabase). La web solo muestra el panel si eres admin,
 * pero la seguridad real está en la base de datos: cada función y política
 * comprueba pocopescas_is_admin() en el servidor (ver supabase/admin.sql).
 */
import { Injectable, computed, inject, resource, signal } from '@angular/core';
import { isSupabaseConfigured } from '../config';
import { AuthService } from './auth.service';
import { supabaseClient } from './backend/supabase-client';
import { Session, UserData } from './models';
import { StoreService } from './store.service';

export interface AdminUser {
  user_id: string; email: string; username: string | null; name: string | null; avatar: string | null;
  created_at: string; last_sign_in_at: string | null; confirmed: boolean; blocked: boolean;
  sessions: number; catches: number; data_updated_at: string | null; is_admin: boolean;
}
export interface Announcement { id: number; message: string; level: 'info' | 'aviso' | 'evento'; active: boolean; created_at: string; }
export interface Visit {
  id: number; created_at: string; session_id: string; path: string; referrer: string; user_agent: string;
  kind: string; agent: string; device: string; browser: string; os: string; lang: string; tz: string;
  screen: string; country: string | null; username: string | null;
}

const sb = supabaseClient;
const check = <T>(r: { data: T; error: { message: string } | null }): T => { if (r.error) throw new Error(r.error.message); return r.data; };

@Injectable({ providedIn: 'root' })
export class AdminService {
  private auth = inject(AuthService);
  private store = inject(StoreService);
  private annTick = signal(0);

  /** ¿El usuario actual es administrador? (lo decide el servidor) */
  readonly isAdminRes = resource({
    params: () => ({ u: this.auth.user()?.id ?? null }),
    loader: async ({ params }) => {
      if (!params.u || !isSupabaseConfigured()) return false;
      try { return !!check(await (await sb()).rpc('pocopescas_is_admin')); } catch { return false; }
    }
  });
  readonly isAdmin = computed(() => this.isAdminRes.hasValue() && this.isAdminRes.value() === true);

  /** Comprobación para el guard (espera a la respuesta del servidor) */
  async checkAdmin(): Promise<boolean> {
    if (!this.auth.user()?.id || !isSupabaseConfigured()) return false;
    try { return !!check(await (await sb()).rpc('pocopescas_is_admin')); } catch { return false; }
  }

  /* ---------- Anuncios (los ven todos) ---------- */
  readonly announcements = resource({
    params: () => ({ t: this.annTick(), u: this.auth.user()?.username }),
    loader: async () => {
      if (!isSupabaseConfigured()) return [] as Announcement[];
      try {
        return check(await (await sb()).from('pocopescas_announcements').select('*').order('created_at', { ascending: false }).limit(50)) as Announcement[];
      } catch { return [] as Announcement[]; }
    }
  });
  readonly activeAnnouncement = computed(() => (this.announcements.hasValue() ? this.announcements.value().find(a => a.active) ?? null : null));
  refreshAnnouncements() { this.annTick.update(v => v + 1); }

  async createAnnouncement(message: string, level: Announcement['level']) {
    check(await (await sb()).from('pocopescas_announcements').insert({ message, level, active: true }));
    this.refreshAnnouncements();
  }
  async setAnnouncementActive(id: number, active: boolean) {
    check(await (await sb()).from('pocopescas_announcements').update({ active }).eq('id', id));
    this.refreshAnnouncements();
  }
  async deleteAnnouncement(id: number) {
    check(await (await sb()).from('pocopescas_announcements').delete().eq('id', id));
    this.refreshAnnouncements();
  }

  /* ---------- Usuarios ---------- */
  async users(): Promise<AdminUser[]> {
    return check(await (await sb()).rpc('pocopescas_admin_users')) as AdminUser[];
  }
  async setBlocked(userId: string, blocked: boolean, reason?: string) {
    check(await (await sb()).rpc('pocopescas_admin_set_blocked', { p_user: userId, p_blocked: blocked, p_reason: reason ?? null }));
  }
  /** Borra fotos, datos y cuenta de un usuario */
  async deleteUser(userId: string) {
    const client = await sb();
    const row = check(await client.from('pocopescas_users').select('data').eq('user_id', userId).maybeSingle()) as { data: UserData } | null;
    const photos = (row?.data?.sessions || []).flatMap(s => AdminService.photoIds(s)).map(id => `${id}.jpg`);
    for (let i = 0; i < photos.length; i += 100) await client.storage.from('photos').remove(photos.slice(i, i + 100));
    check(await client.rpc('pocopescas_admin_delete_user', { p_user: userId }));
  }

  /* ---------- Contenido ---------- */
  /** Elimina una sesión de cualquier usuario (moderación) y sus fotos */
  async deleteSession(username: string, sessionId: string) {
    if (username === this.auth.user()?.username) { await this.store.deleteSession(sessionId); return; }
    const client = await sb();
    const row = check(await client.from('pocopescas_users').select('data').eq('username', username).single()) as { data: UserData };
    const s = row.data.sessions.find(x => x.id === sessionId);
    if (!s) return;
    const data: UserData = { ...row.data, sessions: row.data.sessions.filter(x => x.id !== sessionId), updatedAt: new Date().toISOString() };
    check(await client.from('pocopescas_users').update({ data, updated_at: data.updatedAt }).eq('username', username));
    const photos = AdminService.photoIds(s).map(id => `${id}.jpg`);
    if (photos.length) await client.storage.from('photos').remove(photos);
  }
  static photoIds(s: Session) { return [...(s.photos || []), ...(s.catches || []).map(c => c.photo).filter((x): x is string => !!x)]; }

  /* ---------- Analíticas ---------- */
  async visits(sinceDays: number): Promise<Visit[]> {
    const since = new Date(Date.now() - sinceDays * 86_400_000).toISOString();
    return check(await (await sb()).from('pocopescas_visits').select('*').gte('created_at', since).order('created_at', { ascending: false }).limit(10000)) as Visit[];
  }
  async purgeVisits() {
    check(await (await sb()).from('pocopescas_visits').delete().lt('created_at', new Date().toISOString()));
  }
}
