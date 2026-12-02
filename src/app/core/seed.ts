/*
 * Datos de ejemplo (spots, equipo y sesiones en la zona de Benidorm) y
 * generador de "rivales de ejemplo" para la competición. Semilla fija.
 */
import { SPECIES } from '../data/species';
import { Catch, GearItem, Session, Spot, UserData } from './models';
import { lightAt, moon } from './solunar';
import { isoDate, pad, parseDate, rng, round, trendKey, uid } from './utils';

export const DEMO_SPOTS: Spot[] = [
  { id: 'sp-puerto', name: 'Escollera puerto Benidorm', lat: 38.5352, lng: -0.1318, type: 'Escollera', notes: 'Punta de la escollera, zona permitida. Mucha luz por la noche.' },
  { id: 'sp-poniente', name: 'Playa de Poniente', lat: 38.533, lng: -0.156, type: 'Playa', notes: 'Final de la playa, hacia La Cala.' },
  { id: 'sp-oix', name: "Racó de l'Oix", lat: 38.5395, lng: -0.119, type: 'Roca', notes: 'Rocas bajo el paseo. Cuidado con la mar.' },
  { id: 'sp-altea', name: 'Puerto de Altea', lat: 38.5975, lng: -0.048, type: 'Puerto', notes: 'Escollera exterior.' }
];

export const DEMO_GEAR: GearItem[] = [
  ['Caña', "Caña eging 8'3\" (2,50 m)", 'Acción rápida'], ['Caña', 'Caña spinning 2,70 m 10-40 g', ''], ['Caña', 'Caña surfcasting 4,20 m', ''],
  ['Carrete', 'Carrete 2500 eging', ''], ['Carrete', 'Carrete 4000 spinning', ''], ['Línea', 'Trenzado PE 0.8', ''], ['Línea', 'Fluorocarbono 0,24 mm', 'Bajo'],
  ['Señuelo', 'Egi 3.0 naranja', ''], ['Señuelo', 'Egi 3.5 gamba natural', ''], ['Señuelo', 'Egi 3.0 luminiscente', 'Para noche cerrada'],
  ['Señuelo', 'Minnow 12 cm sardina', ''], ['Señuelo', 'Stickbait 13 cm', ''], ['Cebo', 'Gusana coreana', ''], ['Cebo', 'Cangrejo', '']
].map(([cat, name, notes], i) => ({ id: 'g' + (i + 1), cat, name, notes }));

const SIZES: Record<string, [number, number]> = {
  calamar: [18, 38], sepia: [15, 28], lubina: [28, 62], espeton: [32, 55], sargo: [20, 38], herrera: [18, 30], dorada: [24, 46],
  breca: [14, 24], arana: [15, 28], lecha: [45, 95], caballa: [20, 34], bonito: [38, 60]
};

/** Genera sesiones verosímiles cuyas capturas dependen de las condiciones (para que haya patrones) */
export function generateSessions(seed: number, n: number, skill = 1, prefix = 'demo-'): Session[] {
  const R = rng(seed);
  const pick = <T>(arr: T[]) => arr[Math.floor(R() * arr.length)];
  const between = (a: number, b: number) => a + R() * (b - a);
  const rod = DEMO_GEAR[0].name, spin = DEMO_GEAR[1].name, surf = DEMO_GEAR[2].name;
  const out: Session[] = [];
  for (let i = 0; i < n; i++) {
    const d = new Date();
    // ~15 % de las sesiones en la última semana para que la competición tenga vida
    d.setDate(d.getDate() - Math.floor(R() < 0.15 ? between(0, 6) : between(0, 420)));
    const month = d.getMonth();
    const winter = [9, 10, 11, 0, 1, 2].includes(month);
    const plan = winter
      ? R() < 0.65
        ? { modality: 'Eging', spot: pick(['sp-puerto', 'sp-puerto', 'sp-oix', 'sp-altea']), species: ['calamar', 'sepia'], lures: ['Egi 3.0 naranja', 'Egi 3.5 gamba natural', 'Egi 3.0 luminiscente'], rod }
        : { modality: 'Spinning', spot: pick(['sp-oix', 'sp-poniente', 'sp-altea']), species: ['lubina', 'espeton', 'sargo'], lures: ['Minnow 12 cm sardina', 'Stickbait 13 cm'], rod: spin }
      : R() < 0.55
        ? { modality: 'Surfcasting', spot: 'sp-poniente', species: ['herrera', 'dorada', 'breca', 'arana'], lures: ['Gusana coreana', 'Cangrejo'], rod: surf }
        : { modality: 'Spinning', spot: pick(['sp-puerto', 'sp-oix', 'sp-altea']), species: ['lecha', 'espeton', 'caballa', 'bonito'], lures: ['Stickbait 13 cm', 'Minnow 12 cm sardina'], rod: spin };
    const spot = DEMO_SPOTS.find(s => s.id === plan.spot)!;
    const r = R();
    const startH = plan.modality === 'Eging'
      ? r < 0.7 ? 17 + Math.floor(R() * 4) : 7 + Math.floor(R() * 5)
      : r < 0.4 ? 6 + Math.floor(R() * 2) : r < 0.8 ? 18 + Math.floor(R() * 3) : 10 + Math.floor(R() * 5);
    const start = `${pad(startH)}:${pick(['00', '15', '30', '45'])}`;
    const end = `${pad(Math.min(23, startH + 2 + Math.floor(R() * 2)))}:${pick(['00', '30'])}`;
    const date = isoDate(d);
    const pTrend = round(between(-2.5, 2.2), 1)!;
    const wind = Math.round(between(2, 32));
    const waves = round(between(0.1, 1.9), 1)!;
    const weather = {
      temp: round([12, 13, 15, 17, 20, 24, 27, 28, 25, 21, 16, 13][month] + between(-3, 3), 1),
      hum: Math.round(between(50, 85)), pressure: round(between(1006, 1026), 1), pTrend, trend: trendKey(pTrend) as 'bajando',
      cloud: Math.round(between(0, 100)), wind, windDir: Math.round(between(0, 359)), gust: wind + Math.round(between(4, 15)),
      precip: R() < 0.12 ? round(between(0.2, 3), 1) : 0, code: pick([0, 0, 1, 1, 2, 3, 3, 61]), waves,
      wavePeriod: round(between(3, 8), 1), waterTemp: round([14.5, 14, 14.2, 15.5, 17.5, 21, 24.5, 26, 24.5, 21.5, 18.5, 16][month] + between(-1, 1), 1), auto: true
    };
    const st = parseDate(date, start);
    const light = lightAt(st, spot.lat, spot.lng);
    let exp = 1.1 * skill;
    if (light === 'ocaso' || light === 'alba') exp *= 1.8;
    if (light === 'noche' && plan.modality === 'Eging') exp *= 1.4;
    if (pTrend < -0.4) exp *= 1.6; else if (pTrend > 1.2) exp *= 0.5;
    if (wind > 25) exp *= 0.5;
    if (plan.modality === 'Eging' && moon(st).fraction < 0.4) exp *= 1.4;
    if (plan.modality === 'Spinning' && winter && waves > 0.6) exp *= 1.5;
    if (plan.modality === 'Eging' && waves > 1.2) exp *= 0.5;
    let total = 0, p = 1;
    const L = Math.exp(-exp);
    do { total++; p *= R(); } while (p > L);
    total = Math.min(total - 1, 7);

    const catches: Catch[] = [];
    for (let k = 0; k < total; k++) {
      const spId = plan.species[Math.floor(Math.pow(R(), 1.6) * plan.species.length)];
      const sp = SPECIES.find(s => s.id === spId)!;
      const [a, b] = SIZES[sp.id] || [20, 40];
      const len = Math.round(between(a, b));
      const existing = catches.find(c => c.species === sp.name);
      if (existing && R() < 0.6) { existing.count++; continue; }
      catches.push({
        id: uid(), species: sp.name, count: 1, length: len, weight: round(0.0000125 * len ** 3 * (sp.id === 'calamar' ? 0.7 : 1), 2),
        released: sp.minSize ? len < sp.minSize + 3 || R() < 0.3 : R() < 0.25, lure: pick(plan.lures), photo: null
      });
    }
    out.push({
      id: prefix + i, date, start, end, spotId: spot.id, spotName: spot.name, lat: spot.lat, lng: spot.lng, modality: plan.modality,
      gear: { rod: plan.rod, reel: plan.modality === 'Eging' ? 'Carrete 2500 eging' : 'Carrete 4000 spinning', line: 'Trenzado PE 0.8', leader: 'Fluorocarbono 0,24 mm', lure: plan.lures[0], bait: '' },
      weather, catches, photos: [],
      notes: total === 0 ? pick(['Día de bolo. Agua muy clara.', 'Mucha gente en la zona.', 'Ni una picada, otro día será.']) : pick(['Las picadas llegaron al caer la luz.', 'Buen ambiente, agua algo tomada.', 'Todas en la caída del señuelo.', '']),
      rating: Math.min(5, Math.max(1, Math.round(1.5 + total * 0.8 + between(-0.5, 0.5)))),
      created: new Date().toISOString(), demo: true
    });
  }
  return out;
}

/** Añade los datos de ejemplo conservando los del usuario */
export function withDemoData(d: UserData): UserData {
  return {
    ...d,
    spots: [...DEMO_SPOTS, ...d.spots.filter(s => !s.id.startsWith('sp-'))],
    gear: [...DEMO_GEAR, ...d.gear.filter(g => !/^g\d+$/.test(g.id))],
    sessions: [...generateSessions(20261202, 36), ...d.sessions.filter(s => !s.demo)],
    seeded: true
  };
}
