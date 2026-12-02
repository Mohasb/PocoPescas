/*
 * Cálculos solunares con SunCalc v2.
 * Periodos mayores: tránsito superior e inferior de la luna (±1 h).
 * Periodos menores: salida y puesta de la luna (±30 min).
 */
import * as SunCalc from 'suncalc';
import { LightPeriod, MoonInfo, SolDay, SolPeriod } from './models';
import { parseDate } from './utils';

const PHASES = [
  { max: 0.0335, name: 'Luna nueva', emoji: '🌑', key: 0 },
  { max: 0.2165, name: 'Luna creciente', emoji: '🌒', key: 1 },
  { max: 0.2835, name: 'Cuarto creciente', emoji: '🌓', key: 2 },
  { max: 0.4665, name: 'Gibosa creciente', emoji: '🌔', key: 3 },
  { max: 0.5335, name: 'Luna llena', emoji: '🌕', key: 4 },
  { max: 0.7165, name: 'Gibosa menguante', emoji: '🌖', key: 5 },
  { max: 0.7835, name: 'Cuarto menguante', emoji: '🌗', key: 6 },
  { max: 0.9665, name: 'Luna menguante', emoji: '🌘', key: 7 },
  { max: 1.01, name: 'Luna nueva', emoji: '🌑', key: 0 }
];

const cache = new Map<string, SolDay>();

export function moon(date: Date): MoonInfo {
  const m = SunCalc.getMoonIllumination(date);
  const p = PHASES.find(x => m.phase < x.max)!;
  return { phase: m.phase, fraction: m.fraction, illum: Math.round(m.fraction * 100), name: p.name, emoji: p.emoji, key: p.key };
}

export function solDay(dateISO: string, lat: number, lng: number): SolDay {
  const ck = `${dateISO}|${lat.toFixed(3)}|${lng.toFixed(3)}`;
  const hit = cache.get(ck);
  if (hit) return hit;
  const noon = parseDate(dateISO, '12:00');
  const off = -noon.getTimezoneOffset();
  const sun = SunCalc.getTimes(noon, lat, lng, 0, off);
  const mt = SunCalc.getMoonTimes(noon, lat, lng, off);
  const win = (center: Date, mins: number, type: 'major' | 'minor', label: string): SolPeriod =>
    ({ type, label, center, start: new Date(+center - mins * 60000), end: new Date(+center + mins * 60000) });
  const majors: SolPeriod[] = [];
  if (mt.transit) majors.push(win(mt.transit, 60, 'major', 'Luna en lo alto'));
  if (mt.lowerTransit) majors.push(win(mt.lowerTransit, 60, 'major', 'Luna en el nadir'));
  const minors: SolPeriod[] = [];
  if (mt.rise) minors.push(win(mt.rise, 30, 'minor', 'Salida de la luna'));
  if (mt.set) minors.push(win(mt.set, 30, 'minor', 'Puesta de la luna'));
  majors.sort((a, b) => +a.center - +b.center);
  minors.sort((a, b) => +a.center - +b.center);
  const res: SolDay = {
    date: dateISO, moon: moon(noon),
    sunrise: sun.sunrise, sunset: sun.sunset,
    moonrise: mt.rise ?? null, moonset: mt.set ?? null, majors, minors
  };
  if (cache.size > 2000) cache.clear();
  cache.set(ck, res);
  return res;
}

/** Puntuación solunar (0..1) en un instante */
export function solunarAt(date: Date, sol: SolDay): number {
  const t = +date;
  let best = 0.25;
  for (const p of sol.majors) {
    if (t >= +p.start && t <= +p.end) best = Math.max(best, 1);
    else { const d = Math.min(Math.abs(t - +p.start), Math.abs(t - +p.end)) / 3600000; if (d < 1.5) best = Math.max(best, 0.75 - d * 0.3); }
  }
  for (const p of sol.minors) {
    if (t >= +p.start && t <= +p.end) best = Math.max(best, 0.8);
    else { const d = Math.min(Math.abs(t - +p.start), Math.abs(t - +p.end)) / 3600000; if (d < 1) best = Math.max(best, 0.55 - d * 0.25); }
  }
  return best;
}

/** Franja de luz: alba / dia / ocaso / noche */
export function lightPeriod(date: Date, sunrise: Date | null, sunset: Date | null): LightPeriod {
  if (!sunrise || !sunset) {
    const h = date.getHours();
    return h < 6 || h >= 21 ? 'noche' : h < 9 ? 'alba' : h >= 18 ? 'ocaso' : 'dia';
  }
  const t = +date, sr = +sunrise, ss = +sunset, H = 3600000;
  if (t >= sr - H && t <= sr + 1.5 * H) return 'alba';
  if (t >= ss - 1.5 * H && t <= ss + H) return 'ocaso';
  if (t > sr && t < ss) return 'dia';
  return 'noche';
}

export function lightAt(date: Date, lat: number, lng: number): LightPeriod {
  const t = SunCalc.getTimes(date, lat, lng, 0, -date.getTimezoneOffset());
  return lightPeriod(date, t.sunrise, t.sunset);
}

export const LIGHT_NAMES: Record<LightPeriod, string> = { alba: '🌅 Alba', dia: '☀️ Día', ocaso: '🌇 Ocaso', noche: '🌙 Noche' };
