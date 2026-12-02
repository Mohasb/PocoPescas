/*
 * Índice de actividad de los peces (0-100) por hora y por día.
 * Combina periodos solunares, luz, fase lunar, tendencia de la presión, viento,
 * oleaje, lluvia, temporada + temperatura del agua de la especie objetivo y el
 * factor personal aprendido de tus sesiones.
 */
import { SPECIES } from '../data/species';
import { BestWindow, DayForecast, FactorKey, Features, Forecast, ForecastWx, HourScore, HourWx, MoonInfo, PersonalFactor, SolDay, Species } from './models';
import { bucket } from './insights.service';
import { lightPeriod, solDay, solunarAt } from './solunar';
import { clamp, hhmm, pad, parseDate, trendKey } from './utils';

type Profile = Pick<Species, 'hours' | 'moon' | 'waves' | 'water'> & { id: string; name: string; months: number[] | null };
export type PersonalFn = (f: Partial<Features>) => PersonalFactor;

export const GENERAL: Profile = { id: '', name: 'General', hours: { alba: 1, dia: 0.55, ocaso: 1, noche: 0.65 }, moon: 'any', waves: 'any', months: null, water: [0, 40] };
const W: Record<FactorKey, number> = { solunar: 0.22, luz: 0.2, luna: 0.08, presion: 0.14, viento: 0.12, mar: 0.08, lluvia: 0.06, temporada: 0.1 };
export const FACTOR_NAMES: Record<FactorKey, string> = { solunar: 'Solunar', luz: 'Luz', luna: 'Fase lunar', presion: 'Presión', viento: 'Viento', mar: 'Oleaje', lluvia: 'Lluvia', temporada: 'Temporada' };

const f = {
  luna(m: MoonInfo, pref: string) {
    if (pref === 'dark') return 1 - 0.55 * m.fraction;
    if (pref === 'full') return 0.45 + 0.55 * m.fraction;
    return 0.55 + 0.45 * Math.abs(Math.cos(2 * Math.PI * m.phase));
  },
  presion(dp: number | null | undefined, abs: number | null | undefined) {
    if (dp == null) return null;
    let v = dp <= -3 ? 0.45 : dp <= -0.4 ? 1 : dp < 0.4 ? 0.75 : dp < 1.5 ? 0.55 : 0.35;
    if (abs && abs > 1028) v *= 0.9;
    return v;
  },
  viento(w: number | null | undefined, g: number | null | undefined) {
    if (w == null) return null;
    let v = w < 2 ? 0.75 : w <= 20 ? 1 : w <= 28 ? 0.7 : w <= 38 ? 0.4 : 0.15;
    if (g != null && g > 50) v = Math.min(v, 0.2);
    return v;
  },
  mar(h: number | null | undefined, pref: string) {
    if (h == null) return null;
    if (pref === 'calm') return h < 0.3 ? 1 : h < 0.7 ? 0.85 : h < 1.2 ? 0.6 : h < 2 ? 0.35 : 0.15;
    if (pref === 'moved') return h < 0.3 ? 0.55 : h < 0.6 ? 0.8 : h < 1.5 ? 1 : h < 2.5 ? 0.5 : 0.15;
    return h < 0.2 ? 0.8 : h < 1 ? 1 : h < 1.8 ? 0.7 : h < 2.5 ? 0.4 : 0.15;
  },
  lluvia(p: number | null | undefined, code: number | null | undefined) {
    if (p == null) return null;
    if (code != null && code >= 95) return 0.1;
    return p === 0 ? 0.9 : p < 0.5 ? 1 : p < 2 ? 0.7 : p < 5 ? 0.45 : 0.25;
  },
  temporada(prof: Profile, month: number, sst: number | null | undefined) {
    if (!prof.months) return null;
    let v = prof.months[month];
    if (sst != null) {
      const [a, b] = prof.water;
      const out = sst < a ? a - sst : sst > b ? sst - b : 0;
      v = v * 0.7 + Math.max(0.3, 1 - out * 0.15) * 0.3;
    }
    return v;
  }
};

export const profile = (id: string | null | undefined): Profile => (id && SPECIES.find(s => s.id === id)) || GENERAL;

export function hourScore(h: Partial<HourWx>, date: Date, sol: SolDay, prof: Profile, personal?: PersonalFn): Omit<HourScore, 'time' | 'date' | 'hour'> {
  const period = lightPeriod(date, sol.sunrise, sol.sunset);
  const factors: Record<FactorKey, number | null> = {
    solunar: solunarAt(date, sol), luz: prof.hours[period], luna: f.luna(sol.moon, prof.moon),
    presion: f.presion(h.pTrend, h.pressure), viento: f.viento(h.wind, h.gust), mar: f.mar(h.waves, prof.waves),
    lluvia: f.lluvia(h.precip, h.code), temporada: f.temporada(prof, date.getMonth(), h.sst)
  };
  let s = 0, sw = 0;
  for (const k of Object.keys(factors) as FactorKey[]) { const v = factors[k]; if (v == null) continue; s += W[k] * v; sw += W[k]; }
  let score = clamp(((sw ? s / sw : 0.5) - 0.35) / 0.6, 0, 1) * 100;
  let pf: PersonalFactor = { mult: 1, n: 0, active: false };
  if (personal) {
    pf = personal({
      light: period, moon: bucket.moon(sol.moon.phase), trend: trendKey(h.pTrend),
      wind: bucket.wind(h.wind), waves: bucket.waves(h.waves), season: bucket.season(date.getMonth())
    });
    score *= pf.mult;
  }
  return { score: clamp(score, 2, 99), factors, period, personal: pf };
}

export function bestWindow(hours: HourScore[]): BestWindow | null {
  let best: BestWindow | null = null;
  for (let i = 0; i < hours.length - 1; i++) {
    const a = hours[i], b = hours[i + 1];
    if (+new Date(b.time) - +new Date(a.time) > 3_700_000) continue;
    const sc = (a.score + b.score) / 2;
    if (!best || sc > best.score) best = { score: sc, start: a.time, end: b.time, date: a.date, hour: a.hour };
  }
  return best;
}

export function summarize(hours: HourScore[]) {
  if (!hours.length) return { score: 0, best: null };
  const sorted = hours.map(h => h.score).sort((a, b) => b - a);
  const top = sorted.slice(0, 4).reduce((a, b) => a + b, 0) / Math.min(4, sorted.length);
  const avg = sorted.reduce((a, b) => a + b, 0) / sorted.length;
  return { score: Math.round(top * 0.8 + avg * 0.2), best: bestWindow(hours) };
}

export const fmtWindow = (w: BestWindow | null | undefined) =>
  w ? `${hhmm(new Date(w.start))}–${hhmm(new Date(+new Date(w.end) + 3_600_000))}` : '—';

/** Previsión completa a partir de la meteo */
export function buildForecast(wx: ForecastWx, speciesId: string, personal?: PersonalFn): Forecast {
  const prof = profile(speciesId);
  const days: DayForecast[] = wx.days.map(day => {
    const base = solDay(day.date, wx.lat, wx.lng);
    const sol: SolDay = { ...base, sunrise: day.sunrise ? new Date(day.sunrise) : base.sunrise, sunset: day.sunset ? new Date(day.sunset) : base.sunset };
    const hours: HourScore[] = wx.hourly.filter(h => h.date === day.date).map(h => ({ ...h, ...hourScore(h, new Date(h.time), sol, prof, personal) }));
    return { ...day, sol, hours, ...summarize(hours) };
  });
  const now = new Date();
  const nowH = days[0]?.hours.find(h => h.hour === now.getHours()) ?? days[0]?.hours[0] ?? null;
  const upcoming = days.flatMap(d => d.hours).filter(h => +new Date(h.time) >= +now - 3_600_000);
  return { profileName: prof.name, profileId: prof.id, days, now: nowH, best: bestWindow(upcoming) };
}

/** Sin meteo (calendario a largo plazo): solo luna, sol y temporada */
export function calendarDay(dateISO: string, lat: number, lng: number, speciesId: string) {
  const prof = profile(speciesId);
  const sol = solDay(dateISO, lat, lng);
  const hours: HourScore[] = [];
  for (let h = 0; h < 24; h++) {
    const t = `${dateISO}T${pad(h)}:00`;
    hours.push({ time: t, date: dateISO, hour: h, ...hourScore({}, parseDate(dateISO, pad(h) + ':00'), sol, prof) });
  }
  return { date: dateISO, sol, hours, ...summarize(hours) };
}
