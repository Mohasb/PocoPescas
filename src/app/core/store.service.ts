/*
 * Estado de la app del usuario actual, con signals. Estrategia "offline-first":
 *  1. Todo se guarda al instante en el dispositivo (funciona sin cobertura).
 *  2. Si hay backend en la nube, se sincroniza en segundo plano
 *     (gana la versión modificada más recientemente).
 */
import { Injectable, computed, inject, signal } from '@angular/core';
import { AuthService } from './auth.service';
import { DataBackend } from './backend/data-backend';
import { LOCAL_KEY, readLocal } from './backend/local-backend';
import { GearItem, Loc, Session, Settings, Spot, UserData } from './models';
import { PhotoService } from './photo.service';
import { UiService } from './ui.service';
import { uid } from './utils';

export const DEFAULT_LOC: Loc = { name: 'Benidorm', lat: 38.5382, lng: -0.131 };

export const emptyData = (): UserData => ({
  version: 1, sessions: [], spots: [], gear: [],
  settings: { activeLoc: { ...DEFAULT_LOC }, targetSpecies: '' }, seeded: false
});

export const normalizeData = (d: Partial<UserData> | null | undefined): UserData => {
  const base = emptyData();
  return { ...base, ...(d || {}), settings: { ...base.settings, ...(d?.settings || {}) } };
};

export const totalCatches = (s: Pick<Session, 'catches'>) => (s.catches || []).reduce((a, c) => a + (+c.count || 1), 0);

/** Clave de datos del visitante sin cuenta (solo en este dispositivo, nunca se sube) */
export const GUEST = '__invitado';

export type SyncState = 'local' | 'syncing' | 'synced' | 'pending' | 'error';

@Injectable({ providedIn: 'root' })
export class StoreService {
  private auth = inject(AuthService);
  private photos = inject(PhotoService);
  private ui = inject(UiService);
  private backend = inject(DataBackend);

  private loadedFor: string | null = null;
  private pushTimer: ReturnType<typeof setTimeout> | undefined;
  readonly data = signal<UserData>(emptyData());
  readonly sync = signal<SyncState>('local');

  readonly sessions = computed(() => [...this.data().sessions].sort((a, b) => (b.date + (b.start || '')).localeCompare(a.date + (a.start || ''))));
  readonly spots = computed(() => this.data().spots);
  readonly gear = computed(() => this.data().gear);
  readonly settings = computed(() => this.data().settings);
  readonly activeLoc = computed(() => this.data().settings.activeLoc || DEFAULT_LOC);
  readonly totalCatchCount = computed(() => this.data().sessions.reduce((a, s) => a + totalCatches(s), 0));

  constructor() {
    window.addEventListener('online', () => { if (this.sync() === 'pending' || this.sync() === 'error') this.schedulePush(0); });
  }

  /** ¿Se sincroniza este usuario con la nube? (el usuario demo se queda en local) */
  get remote() { const u = this.auth.user(); return this.backend.kind === 'cloud' && !!u && !u.demo; }

  /**
   * Carga los datos del usuario actual (lo llama el guard de rutas).
   * Devuelve true si es la primera carga de este usuario.
   */
  async ensureLoaded(): Promise<boolean> {
    const u = this.auth.user()?.username ?? GUEST;
    if (u === this.loadedFor) return false;
    this.loadedFor = u;
    this.data.set(normalizeData(readLocal(u)));
    this.sync.set(this.remote ? 'syncing' : 'local');
    if (this.remote) {
      // No bloqueamos más de 5 s: sin cobertura seguimos con la copia local
      await Promise.race([this.pull(u), new Promise(r => setTimeout(r, 5000))]);
    }
    return true;
  }

  /** Trae los datos de la nube y resuelve conflictos (gana el más reciente) */
  async pull(u = this.loadedFor) {
    if (!u || !this.remote) return;
    try {
      const remote = await this.backend.loadUser(u);
      if (u !== this.loadedFor) return;
      const local = this.data();
      if (remote && (remote.updatedAt || '') >= (local.updatedAt || '')) {
        const d = normalizeData(remote);
        this.data.set(d);
        this.writeCache(d);
        this.sync.set('synced');
      } else if (local.updatedAt) {
        this.schedulePush(0); // lo local es más nuevo (o la nube está vacía)
      } else {
        this.sync.set('synced');
      }
    } catch {
      this.sync.set('pending');
    }
  }

  private writeCache(d: UserData) {
    if (!this.loadedFor) return;
    try { localStorage.setItem(LOCAL_KEY(this.loadedFor), JSON.stringify(d)); }
    catch { this.ui.toast('No se pudo guardar en el dispositivo: almacenamiento lleno', 'err'); }
  }

  private commit(next: UserData) {
    next = { ...next, updatedAt: new Date().toISOString() };
    this.data.set(next);
    this.writeCache(next);
    this.schedulePush();
  }

  private schedulePush(delay = 1200) {
    if (!this.remote) return;
    this.sync.set('pending');
    clearTimeout(this.pushTimer);
    this.pushTimer = setTimeout(() => this.push(), delay);
  }

  private async push() {
    const u = this.auth.user();
    if (!u || !this.remote || u.username !== this.loadedFor) return;
    this.sync.set('syncing');
    try {
      await this.photos.flushPending();
      await this.backend.saveUser({ username: u.username, name: u.name, avatar: u.avatar || '🎣' }, this.data());
      this.sync.set('synced');
    } catch {
      this.sync.set('error');
    }
  }

  /** Fuerza una sincronización manual */
  async syncNow() { await this.push(); await this.pull(); }

  /** Al cerrar sesión */
  reset() { clearTimeout(this.pushTimer); this.loadedFor = null; this.data.set(emptyData()); this.sync.set('local'); }

  private patch(fn: (d: UserData) => Partial<UserData>) { const d = this.data(); this.commit({ ...d, ...fn(d) }); }

  /* Ajustes */
  setSetting<K extends keyof Settings>(k: K, v: Settings[K]) { this.patch(d => ({ settings: { ...d.settings, [k]: v } })); }
  setActiveLoc(loc: Loc) { this.setSetting('activeLoc', { name: loc.name || 'Punto del mapa', lat: +loc.lat, lng: +loc.lng, spotId: loc.spotId ?? null }); }

  /* Spots */
  spot(id: string | null | undefined) { return id ? this.data().spots.find(s => s.id === id) : undefined; }
  saveSpot(spot: Omit<Spot, 'id'> & { id?: string }): Spot {
    const s: Spot = { ...spot, id: spot.id || uid() } as Spot;
    this.patch(d => ({ spots: d.spots.some(x => x.id === s.id) ? d.spots.map(x => (x.id === s.id ? s : x)) : [...d.spots, s] }));
    return s;
  }
  deleteSpot(id: string) { this.patch(d => ({ spots: d.spots.filter(s => s.id !== id) })); }

  /* Sesiones */
  session(id: string | null | undefined) { return id ? this.data().sessions.find(s => s.id === id) : undefined; }
  saveSession(input: Omit<Session, 'id'> & { id?: string }): Session {
    const now = new Date().toISOString();
    const s: Session = { ...input, id: input.id || uid(), created: input.created || now, updated: now } as Session;
    this.patch(d => ({ sessions: d.sessions.some(x => x.id === s.id) ? d.sessions.map(x => (x.id === s.id ? s : x)) : [...d.sessions, s] }));
    return s;
  }
  async deleteSession(id: string) {
    const s = this.session(id);
    if (!s) return;
    for (const p of StoreService.photoIds(s)) await this.photos.del(p);
    this.patch(d => ({ sessions: d.sessions.filter(x => x.id !== id) }));
  }
  static photoIds(s: Session) { return [...(s.photos || []), ...(s.catches || []).map(c => c.photo).filter((x): x is string => !!x)]; }

  /* Equipo */
  saveGear(g: Omit<GearItem, 'id'> & { id?: string }) {
    const item: GearItem = { ...g, id: g.id || uid() } as GearItem;
    this.patch(d => ({ gear: d.gear.some(x => x.id === item.id) ? d.gear.map(x => (x.id === item.id ? item : x)) : [...d.gear, item] }));
  }
  deleteGear(id: string) { this.patch(d => ({ gear: d.gear.filter(g => g.id !== id) })); }

  /** Sustituye/añade datos en bloque (datos de ejemplo, importación) */
  replace(fn: (d: UserData) => UserData) { this.commit(fn(this.data())); }

  /* Copias de seguridad */
  async exportAll(): Promise<string> {
    const photos: Record<string, string> = {};
    for (const s of this.data().sessions) for (const id of StoreService.photoIds(s)) {
      const p = await this.photos.get(id);
      if (p?.startsWith('data:')) photos[id] = p;
    }
    return JSON.stringify({ app: 'POCOPESCAS', exported: new Date().toISOString(), user: this.loadedFor, data: this.data(), photos });
  }
  async importAll(json: string) {
    const obj = JSON.parse(json);
    if (obj.app !== 'POCOPESCAS' || !obj.data) throw new Error('El archivo no es una copia de POCOPESCAS');
    for (const [id, p] of Object.entries(obj.photos || {})) await this.photos.put(id, p as string);
    const merge = <T extends { id: string }>(a: T[], b: T[] = []) => [...a, ...b.filter(x => !a.some(y => y.id === x.id))];
    this.patch(d => ({ sessions: merge(d.sessions, obj.data.sessions), spots: merge(d.spots, obj.data.spots), gear: merge(d.gear, obj.data.gear) }));
  }
  async wipe() {
    for (const s of this.data().sessions) for (const id of StoreService.photoIds(s)) await this.photos.del(id);
    this.commit({ ...emptyData(), seeded: true });
  }
}
