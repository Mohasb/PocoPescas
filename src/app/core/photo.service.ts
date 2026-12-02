/*
 * Fotos: caché local en IndexedDB + subida al backend (si es en la nube).
 * Si una subida falla (sin cobertura en la escollera…), queda pendiente y se
 * reintenta en la siguiente sincronización.
 */
import { Injectable, inject } from '@angular/core';
import { DataBackend } from './backend/data-backend';

const PENDING_KEY = 'pocopescas:pendingPhotos';

@Injectable({ providedIn: 'root' })
export class PhotoService {
  private backend = inject(DataBackend);
  private db: Promise<IDBDatabase> | null = null;

  private open(): Promise<IDBDatabase> {
    this.db ??= new Promise((res, rej) => {
      const r = indexedDB.open('pocopescas-photos', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('photos');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return this.db;
  }

  private async tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
    const db = await this.open();
    return new Promise((res, rej) => {
      const t = db.transaction('photos', mode);
      const req = fn(t.objectStore('photos'));
      t.oncomplete = () => res(req.result as T);
      t.onerror = () => rej(t.error);
    });
  }

  private pending(): string[] { try { return JSON.parse(localStorage.getItem(PENDING_KEY) || '[]'); } catch { return []; } }
  private setPending(ids: string[]) { localStorage.setItem(PENDING_KEY, JSON.stringify([...new Set(ids)])); }

  /** Guarda en local y sube a la nube */
  async put(id: string, dataURL: string) {
    await this.tx('readwrite', s => s.put(dataURL, id));
    if (this.backend.kind === 'local') return;
    try { await this.backend.putPhoto(id, dataURL); }
    catch { this.setPending([...this.pending(), id]); }
  }

  /** Foto en local o, si no está, su URL en la nube */
  async get(id: string): Promise<string | null> {
    const local = await this.tx<string>('readonly', s => s.get(id)).catch(() => null);
    return local ?? this.backend.photoUrl(id);
  }

  async del(id: string) {
    await this.tx('readwrite', s => s.delete(id)).catch(() => undefined);
    this.setPending(this.pending().filter(p => p !== id));
    if (this.backend.kind !== 'local') await this.backend.deletePhoto(id).catch(() => undefined);
  }

  /** Reintenta las subidas pendientes */
  async flushPending() {
    if (this.backend.kind === 'local') return;
    const left: string[] = [];
    for (const id of this.pending()) {
      const data = await this.tx<string>('readonly', s => s.get(id)).catch(() => null);
      if (!data) continue;
      try { await this.backend.putPhoto(id, data); } catch { left.push(id); }
    }
    this.setPending(left);
  }
}
