/*
 * Competición: ¿quién pesca más?
 *
 * Participantes:
 *  1. La comunidad (CommunityService): tú + todos los usuarios del backend.
 *     Con Supabase son todos los pescadores, desde cualquier dispositivo.
 *  2. "Tarjetas de competición" importadas (JSON) y rivales de ejemplo:
 *     útiles sin nube o para invitar a alguien que no usa la app.
 */
import { Injectable, computed, inject, signal } from '@angular/core';
import { SPECIES } from '../data/species';
import { AuthService } from './auth.service';
import { findSpecies } from './art';
import { Session } from './models';
import { generateSessions } from './seed';
import { CommunityService } from './community.service';
import { StoreService } from './store.service';
import { MONTHS_LONG, isoDate, normalize, parseDate } from './utils';

export type CompSession = Pick<Session, 'date' | 'start' | 'spotName' | 'modality'> & {
  catches: { species: string; count: number; length: number | null; weight: number | null; released: boolean }[];
};
export type Source = 'tú' | 'comunidad' | 'este dispositivo' | 'tarjeta' | 'ejemplo';
export interface Card { app: 'POCOPESCAS-card'; username: string; name: string; avatar: string; exported: string; sessions: CompSession[]; example?: boolean; }
export interface Participant { username: string; name: string; avatar: string; source: Source; sessions: CompSession[]; updated?: string; }
export type Period = 'semana' | 'mes' | 'anio' | 'todo';
export type Metric = 'puntos' | 'capturas' | 'peso' | 'pieza' | 'especies';
export interface Achievement { id: string; icon: string; name: string; desc: string; }
export interface Row {
  p: Participant; points: number; catches: number; weight: number; species: number; sessions: number;
  biggest: { species: string; length: number | null; weight: number | null; date: string } | null;
  released: number; achievements: Achievement[]; value: number; display: string;
}

const CARDS_KEY = 'pocopescas:competition:cards';

export const ACHIEVEMENTS: (Achievement & { test: (p: Participant, s: Stats) => boolean })[] = [
  { id: 'primera', icon: '🎣', name: 'Primera captura', desc: 'Registra tu primera captura', test: (_, s) => s.catches >= 1 },
  { id: 'diez', icon: '🔟', name: 'Diez y subiendo', desc: '10 capturas', test: (_, s) => s.catches >= 10 },
  { id: 'cincuenta', icon: '🏅', name: 'Medio centenar', desc: '50 capturas', test: (_, s) => s.catches >= 50 },
  { id: 'calamarero', icon: '🦑', name: 'Calamarero', desc: '10 calamares', test: (_, s) => (s.bySpecies['calamar'] || 0) >= 10 },
  { id: 'coleccionista', icon: '🧬', name: 'Coleccionista', desc: '8 especies distintas', test: (_, s) => s.species >= 8 },
  { id: 'suelta', icon: '💙', name: 'Captura y suelta', desc: '10 peces devueltos al mar', test: (_, s) => s.released >= 10 },
  { id: 'madrugador', icon: '🌅', name: 'Madrugador', desc: '5 sesiones empezando antes de las 8:00', test: p => p.sessions.filter(x => x.start && x.start < '08:00').length >= 5 },
  { id: 'nocturno', icon: '🌙', name: 'Búho', desc: '5 sesiones empezando a partir de las 20:00', test: p => p.sessions.filter(x => x.start && x.start >= '20:00').length >= 5 },
  { id: 'pieza', icon: '🐋', name: 'Piezón', desc: 'Una captura de 3 kg o más', test: (_, s) => (s.biggest?.weight || 0) >= 3 },
  { id: 'constante', icon: '📅', name: 'Constante', desc: '20 sesiones registradas', test: p => p.sessions.length >= 20 }
];

interface Stats {
  points: number; catches: number; weight: number; species: number; released: number; bySpecies: Record<string, number>;
  biggest: Row['biggest'];
}

/** Puntos: 10 por pieza + 0,5 por cm + 20 por kg + 5 por pieza soltada + 15 por especie nueva en el periodo */
export function score(sessions: CompSession[]): Stats {
  let points = 0, catches = 0, weight = 0, released = 0;
  const bySpecies: Record<string, number> = {};
  let biggest: Row['biggest'] = null;
  for (const s of sessions) for (const c of s.catches) {
    const n = +c.count || 1;
    const id = findSpecies(c.species)?.id || normalize(c.species);
    catches += n; bySpecies[id] = (bySpecies[id] || 0) + n;
    weight += (c.weight || 0) * n;
    if (c.released) released += n;
    points += 10 * n + Math.round((c.length || 0) * 0.5) + Math.round((c.weight || 0) * 20) + (c.released ? 5 * n : 0);
    const bw = biggest?.weight || 0, bl = biggest?.length || 0;
    if ((c.weight || 0) > bw || (!(c.weight || 0) && !bw && (c.length || 0) > bl) || ((c.weight || 0) === bw && (c.length || 0) > bl))
      biggest = { species: c.species, length: c.length, weight: c.weight, date: s.date };
  }
  const species = Object.keys(bySpecies).length;
  points += species * 15;
  return { points, catches, weight: Math.round(weight * 100) / 100, species, released, bySpecies, biggest };
}

export function inPeriod(date: string, period: Period, now = new Date()): boolean {
  if (period === 'todo') return true;
  const d = parseDate(date);
  if (period === 'anio') return d.getFullYear() === now.getFullYear();
  if (period === 'mes') return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  const monday = new Date(now); monday.setHours(0, 0, 0, 0); monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return d >= monday && date <= isoDate(now);
}

const lite = (s: Session): CompSession => ({
  date: s.date, start: s.start, spotName: s.spotName, modality: s.modality,
  catches: (s.catches || []).map(c => ({ species: c.species, count: c.count, length: c.length, weight: c.weight, released: c.released }))
});

@Injectable({ providedIn: 'root' })
export class CompetitionService {
  private auth = inject(AuthService);
  private store = inject(StoreService);
  private community = inject(CommunityService);
  readonly cards = signal<Card[]>(this.readCards());
  readonly cloud = this.community.kind === 'cloud';

  readonly participants = computed<Participant[]>(() => {
    const me = this.auth.user();
    if (!me) return [];
    const cloud = this.community.kind === 'cloud';
    const list: Participant[] = this.community.users().map(u => ({
      username: u.username, name: u.name, avatar: u.avatar, updated: u.updatedAt,
      source: u.username === me.username ? 'tú' : cloud ? 'comunidad' : 'este dispositivo',
      sessions: (u.data.sessions || []).map(lite)
    }));
    for (const c of this.cards()) {
      if (list.some(p => p.username === c.username)) continue;
      list.push({ username: c.username, name: c.name, avatar: c.avatar, source: c.example ? 'ejemplo' : 'tarjeta', sessions: c.sessions, updated: c.exported });
    }
    return list;
  });

  refresh() { this.community.refresh(); }

  ranking(period: Period, metric: Metric): Row[] {
    const rows: Row[] = this.participants().map(p => {
      const ss = p.sessions.filter(s => inPeriod(s.date, period));
      const st = score(ss);
      const all = period === 'todo' ? st : score(p.sessions);
      const achievements = ACHIEVEMENTS.filter(a => a.test(p, all)).map(({ test: _t, ...a }) => a);
      const r: Row = { p, points: st.points, catches: st.catches, weight: st.weight, species: st.species, sessions: ss.length, biggest: st.biggest, released: st.released, achievements, value: 0, display: '' };
      switch (metric) {
        case 'puntos': r.value = st.points; r.display = `${st.points} pts`; break;
        case 'capturas': r.value = st.catches; r.display = `${st.catches}`; break;
        case 'peso': r.value = st.weight; r.display = `${st.weight.toFixed(2)} kg`; break;
        case 'especies': r.value = st.species; r.display = `${st.species}`; break;
        case 'pieza': r.value = (st.biggest?.weight || 0) * 1000 + (st.biggest?.length || 0);
          r.display = st.biggest ? `${st.biggest.species} ${[st.biggest.length ? st.biggest.length + ' cm' : '', st.biggest.weight ? st.biggest.weight + ' kg' : ''].filter(Boolean).join(' · ')}` : '—'; break;
      }
      return r;
    });
    return rows.sort((a, b) => b.value - a.value || b.points - a.points);
  }

  /** Reto del mes: mayor ejemplar de la especie con más temporada este mes */
  monthlyChallenge() {
    const now = new Date(), m = now.getMonth();
    const sp = [...SPECIES].sort((a, b) => b.months[m] - a.months[m])[0];
    const rows = this.participants().map(p => {
      let best: { length: number | null; weight: number | null; date: string } | null = null;
      for (const s of p.sessions.filter(x => inPeriod(x.date, 'mes'))) for (const c of s.catches) {
        if (findSpecies(c.species)?.id !== sp.id) continue;
        if (!best || (c.length || 0) > (best.length || 0)) best = { length: c.length, weight: c.weight, date: s.date };
      }
      return { p, best };
    }).filter(r => r.best).sort((a, b) => (b.best!.length || 0) - (a.best!.length || 0));
    return { species: sp, title: `El mayor ${sp.name.split(' (')[0].toLowerCase()} de ${MONTHS_LONG[m].toLowerCase()}`, rows };
  }

  /* ---- Tarjetas ---- */
  myCard(): Card {
    const me = this.auth.user()!;
    return { app: 'POCOPESCAS-card', username: me.username, name: me.name, avatar: me.avatar || '🎣', exported: new Date().toISOString(), sessions: this.store.data().sessions.map(lite) };
  }
  importCard(json: string): Card {
    const c = JSON.parse(json) as Card;
    if (c.app !== 'POCOPESCAS-card' || !c.username || !Array.isArray(c.sessions)) throw new Error('No es una tarjeta de competición de POCOPESCAS');
    if (c.username === this.auth.user()?.username) throw new Error('Esa es tu propia tarjeta 😉');
    this.saveCards([...this.cards().filter(x => x.username !== c.username), { ...c, example: false }]);
    return c;
  }
  removeCard(username: string) { this.saveCards(this.cards().filter(c => c.username !== username)); }

  loadExampleRivals() {
    const rivals: Card[] = [
      { username: 'rafa-ejemplo', name: 'Rafa "el Espetón"', avatar: '🐊', seed: 777, n: 30, skill: 1.15 },
      { username: 'marta-ejemplo', name: 'Marta Surfcasting', avatar: '🌊', seed: 4242, n: 26, skill: 0.95 },
      { username: 'toni-ejemplo', name: 'Toni del Puerto', avatar: '⚓', seed: 99, n: 18, skill: 0.8 }
    ].map(r => ({
      app: 'POCOPESCAS-card' as const, username: r.username, name: r.name, avatar: r.avatar, exported: new Date().toISOString(), example: true,
      sessions: generateSessions(r.seed, r.n, r.skill, r.username + '-').map(lite)
    }));
    this.saveCards([...this.cards().filter(c => !c.example), ...rivals]);
  }
  removeExampleRivals() { this.saveCards(this.cards().filter(c => !c.example)); }

  private readCards(): Card[] { try { return JSON.parse(localStorage.getItem(CARDS_KEY) || '[]'); } catch { return []; } }
  private saveCards(c: Card[]) { localStorage.setItem(CARDS_KEY, JSON.stringify(c)); this.cards.set(c); }
}
