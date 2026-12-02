/*
 * "Aprende de tus hábitos": analiza tus sesiones y calcula en qué condiciones
 * pescas más. Es un `computed`: se recalcula solo cuando cambian tus sesiones.
 * Se usa para los consejos personalizados y para ajustar el índice de previsión.
 */
import { Injectable, computed, inject } from '@angular/core';
import { Features, PersonalFactor, Session, Tip } from './models';
import { lightAt, moon } from './solunar';
import { DEFAULT_LOC, StoreService, totalCatches } from './store.service';
import { clamp, parseDate } from './utils';

const K = 3; // suavizado bayesiano

export const LABELS: Record<string, Record<string, string>> = {
  light: { alba: 'al alba', dia: 'a plena luz del día', ocaso: 'al atardecer', noche: 'de noche' },
  moon: { nueva: 'con luna nueva', creciente: 'en cuarto creciente', llena: 'con luna llena', menguante: 'en cuarto menguante' },
  trend: { bajando: 'con la presión bajando', estable: 'con la presión estable', subiendo: 'con la presión subiendo' },
  wind: { flojo: 'con viento flojo', moderado: 'con viento moderado', fuerte: 'con viento fuerte' },
  waves: { calma: 'con el mar en calma', marejadilla: 'con marejadilla', marejada: 'con marejada o más' },
  season: { invierno: 'en invierno', primavera: 'en primavera', verano: 'en verano', otono: 'en otoño' }
};
const ICONS: Record<string, string> = { light: '🌅', moon: '🌙', trend: '📉', wind: '🌬️', waves: '🌊', season: '🗓️', modality: '🎣', spot: '📍', lure: '🪝' };

export const bucket = {
  moon: (phase: number) => ['nueva', 'creciente', 'llena', 'menguante'][Math.round(phase * 4) % 4],
  wind: (v: number | null | undefined) => (v == null ? null : v < 10 ? 'flojo' : v < 25 ? 'moderado' : 'fuerte'),
  waves: (v: number | null | undefined) => (v == null ? null : v < 0.5 ? 'calma' : v < 1.2 ? 'marejadilla' : 'marejada'),
  season: (m: number) => ([11, 0, 1].includes(m) ? 'invierno' : m <= 4 ? 'primavera' : m <= 7 ? 'verano' : 'otono')
};

export function features(s: Pick<Session, 'date' | 'start' | 'lat' | 'lng' | 'weather' | 'catches' | 'gear' | 'modality' | 'spotId'>): Features {
  const d = parseDate(s.date, s.start || '12:00');
  const w = s.weather || {};
  const dp = w.pTrend;
  return {
    light: lightAt(d, s.lat ?? DEFAULT_LOC.lat, s.lng ?? DEFAULT_LOC.lng),
    moon: bucket.moon(moon(d).phase),
    trend: w.trend || (dp == null ? null : dp <= -0.4 ? 'bajando' : dp < 0.4 ? 'estable' : 'subiendo'),
    wind: bucket.wind(w.wind),
    waves: bucket.waves(w.waves),
    season: bucket.season(d.getMonth()),
    modality: s.modality || null,
    spot: s.spotId || null,
    lure: [...new Set([...(s.catches || []).map(c => c.lure).filter(Boolean), ...(s.gear?.lure ? [s.gear.lure] : [])])]
  };
}

interface Stat { n: number; sum: number; hits: number; mean: number; smooth: number; ratio: number; }
export interface Analysis { n: number; mean: number; success: number; stats: Record<string, Record<string, Stat>>; features: Map<string, Features>; }

@Injectable({ providedIn: 'root' })
export class InsightsService {
  private store = inject(StoreService);

  readonly analysis = computed<Analysis>(() => {
    const sessions = this.store.data().sessions;
    const n = sessions.length;
    const values = sessions.map(totalCatches);
    const mean = n ? values.reduce((a, b) => a + b, 0) / n : 0;
    const stats: Analysis['stats'] = {};
    const feats = new Map<string, Features>();
    sessions.forEach((s, i) => {
      const f = features(s);
      feats.set(s.id, f);
      for (const [k, v] of Object.entries(f)) {
        for (const val of Array.isArray(v) ? v : [v]) {
          if (val == null) continue;
          const st = ((stats[k] ||= {})[val] ||= { n: 0, sum: 0, hits: 0, mean: 0, smooth: 0, ratio: 1 });
          st.n++; st.sum += values[i]; if (values[i] > 0) st.hits++;
        }
      }
    });
    for (const k in stats) for (const v in stats[k]) {
      const st = stats[k][v];
      st.mean = st.sum / st.n;
      st.smooth = (st.sum + K * mean) / (st.n + K);
      st.ratio = mean > 0 ? st.smooth / mean : 1;
    }
    return { n, mean, success: n ? values.filter(v => v > 0).length / n : 0, stats, features: feats };
  });

  /** Multiplicador personal para una hora de previsión */
  personalFactor(f: Partial<Features>): PersonalFactor {
    const a = this.analysis();
    if (a.n < 4 || a.mean === 0) return { mult: 1, n: a.n, active: false };
    const weight = Math.min(1, a.n / 30);
    let mult = 1;
    for (const k of ['light', 'moon', 'trend', 'wind', 'waves', 'season'] as const) {
      const v = f[k];
      const st = v ? a.stats[k]?.[v as string] : undefined;
      if (!st || st.n < 2) continue;
      mult *= Math.pow(clamp(st.ratio, 0.75, 1.3), weight);
    }
    return { mult: clamp(mult, 0.7, 1.35), n: a.n, active: true };
  }

  tips(max = 6): Tip[] {
    const a = this.analysis();
    if (a.n < 3) return [];
    const out: Tip[] = [];
    for (const k of ['light', 'moon', 'trend', 'wind', 'waves', 'season', 'modality', 'spot', 'lure']) {
      for (const [v, st] of Object.entries(a.stats[k] || {})) {
        if (st.n < 2) continue;
        const pct = Math.round((st.ratio - 1) * 100);
        if (Math.abs(pct) < 12) continue;
        let label = LABELS[k]?.[v];
        if (k === 'modality') label = 'pescando a ' + v;
        if (k === 'spot') { const sp = this.store.spot(v); if (!sp) continue; label = 'en ' + sp.name; }
        if (k === 'lure') label = 'con ' + v;
        out.push({ key: k, value: v, pct, n: st.n, label, icon: ICONS[k], positive: pct > 0, mean: st.mean });
      }
    }
    out.sort((x, y) => Math.abs(y.pct) * Math.sqrt(y.n) - Math.abs(x.pct) * Math.sqrt(x.n));
    const pos = out.filter(x => x.positive).slice(0, Math.ceil(max * 0.67));
    return [...pos, ...out.filter(x => !x.positive).slice(0, max - pos.length)];
  }
}
