/* Notificaciones (toasts), confirmaciones, visor de fotos y tema, con signals */
import { Injectable, signal } from '@angular/core';

export interface Toast { id: number; msg: string; type: '' | 'ok' | 'err'; }
export interface ConfirmReq { msg: string; ok: string; danger: boolean; resolve: (v: boolean) => void; }
export type Theme = 'auto' | 'light' | 'dark';

@Injectable({ providedIn: 'root' })
export class UiService {
  readonly toasts = signal<Toast[]>([]);
  readonly confirmReq = signal<ConfirmReq | null>(null);
  readonly lightboxSrc = signal<string | null>(null);
  readonly locationPickerOpen = signal(false);
  readonly theme = signal<Theme>((localStorage.getItem('pocopescas:theme') as Theme) || 'dark'); // oscuro por defecto
  private seq = 0;

  constructor() { this.applyTheme(this.theme()); }

  toast(msg: string, type: Toast['type'] = '') {
    const id = ++this.seq;
    this.toasts.update(t => [...t, { id, msg, type }]);
    setTimeout(() => this.toasts.update(t => t.filter(x => x.id !== id)), 2800);
  }

  confirm(msg: string, opts: { ok?: string; danger?: boolean } = {}): Promise<boolean> {
    return new Promise(resolve => this.confirmReq.set({ msg, ok: opts.ok || 'Aceptar', danger: !!opts.danger, resolve }));
  }
  answer(v: boolean) { this.confirmReq()?.resolve(v); this.confirmReq.set(null); }

  setTheme(t: Theme) { localStorage.setItem('pocopescas:theme', t); this.theme.set(t); this.applyTheme(t); }
  isDark() {
    const t = this.theme();
    return t === 'auto' ? matchMedia('(prefers-color-scheme: dark)').matches : t === 'dark';
  }
  private applyTheme(t: Theme) {
    if (t === 'auto') delete document.documentElement.dataset['theme'];
    else document.documentElement.dataset['theme'] = t;
  }
}
