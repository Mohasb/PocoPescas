/* Ilustraciones SVG de especies generadas a partir de los parámetros "art" */
import { SPECIES } from '../data/species';
import { Species, SpeciesArt } from './models';
import { normalize } from './utils';

let seq = 0;

const BODIES: Record<string, string> = {
  fish: 'M20 50 C 50 18, 140 18, 172 46 Q 178 50 172 54 C 140 82, 50 82, 20 50 Z',
  tall: 'M22 50 C 48 6, 140 8, 172 44 Q 179 50 172 56 C 140 92, 48 94, 22 50 Z',
  long: 'M14 50 C 50 34, 140 32, 186 46 Q 193 50 186 54 C 140 68, 50 66, 14 50 Z',
  eel: 'M6 52 C 40 40 80 62 120 48 C 150 40 176 42 192 48 Q 197 52 190 56 C 172 62 150 60 120 58 C 80 72 40 60 6 56 Z'
};

function fish(a: SpeciesArt, shape: keyof typeof BODIES): string {
  const id = 'sp' + (++seq);
  const body = BODIES[shape];
  const back = a.back || a.fin;
  const tall = shape === 'tall', long = shape === 'long', eel = shape === 'eel';
  const eye = long ? [170, 46, 4.5] : eel ? [182, 49, 3.5] : tall ? [156, 40, 6] : [158, 44, 5.5];
  let parts = '';

  // cola
  if (!eel) parts += long
    ? `<path d="M18 50 L 0 30 Q 9 50 0 70 Z" fill="${a.fin}"/>`
    : `<path d="M26 50 L 2 ${tall ? 22 : 26} Q 12 50 2 ${tall ? 78 : 74} Z" fill="${a.fin}"/>`;

  // aletas
  if (tall) parts += `<path d="M58 22 L62 8 L70 16 L76 5 L84 13 L91 4 L99 12 L107 5 L114 13 L122 8 L132 22 Z" fill="${a.fin}"/>
    <path d="M86 78 L 96 94 L 116 80 Z" fill="${a.fin}"/>`;
  else if (long) parts += `<path d="M70 38 Q 82 24 96 36 Z" fill="${a.fin}"/><path d="M118 36 Q 128 28 140 37 Z" fill="${a.fin}"/><path d="M110 63 Q 120 72 134 62 Z" fill="${a.fin}"/>`;
  else if (eel) parts += `<path d="M30 46 C 70 36 110 50 150 42 L 150 45 C 110 54 70 40 30 50 Z" fill="${a.fin}"/>`;
  else parts += `<path d="M66 27 Q 95 4 128 26 Z" fill="${a.fin}"/><path d="M90 73 Q 102 90 120 72 Z" fill="${a.fin}"/>`;

  // cuerpo
  parts += `<path d="${body}" fill="url(#g${id})"/>`;

  // patrones (recortados al cuerpo)
  let pat = '';
  if (a.bars) {
    const n = a.bars, x0 = tall ? 52 : 44, x1 = tall ? 140 : 150;
    for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * i / (n - 1 || 1); pat += `<rect x="${x - 3}" y="0" width="${long ? 3 : 5}" height="100" fill="${back}" opacity=".45"/>`; }
  }
  if (a.stripes) {
    const n = a.stripes;
    for (let i = 0; i < n; i++) { const y = 34 + 32 * i / (n - 1 || 1); pat += `<path d="M10 ${y} Q 100 ${y - 4} 190 ${y}" stroke="${a.stripeColor || back}" stroke-width="2" fill="none" opacity=".55"/>`; }
  }
  if (a.wave) for (let i = 0; i < 9; i++) pat += `<path d="M${40 + i * 14} 26 q 6 8 0 16 q -6 8 0 14" stroke="${back}" stroke-width="2.6" fill="none" opacity=".75"/>`;
  if (a.band) pat += `<path d="M14 52 Q 100 44 186 50" stroke="${a.band}" stroke-width="5" fill="none" opacity=".9"/>`;
  if (a.dots) [[70, 40], [90, 34], [110, 42], [84, 52], [126, 36], [104, 56], [140, 48], [60, 52], [120, 60]].forEach(([x, y]: number[]) => { pat += `<circle cx="${x}" cy="${y}" r="2.4" fill="${a.dots}" opacity=".8"/>`; });
  if (a.spot) pat += `<ellipse cx="${tall ? 32 : 30}" cy="50" rx="8" ry="${tall ? 12 : 9}" fill="#1b1b1b" opacity=".85"/>`;
  if (a.mask) pat += `<path d="M146 26 Q 152 34 150 44" stroke="${a.mask}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  if (pat) parts += `<g clip-path="url(#c${id})">${pat}</g>`;

  // detalles
  if (!eel) parts += `<path d="M${eye[0] - 18} ${eye[1] - 12} Q ${eye[0] - 8} 52 ${eye[0] - 18} ${tall ? 70 : 64}" stroke="${back}" stroke-width="2" fill="none" opacity=".6"/>`;
  parts += `<path d="M${long ? 150 : 140} 56 Q ${long ? 140 : 128} 66 ${long ? 132 : 120} 60 Z" fill="${a.fin}" opacity=".85"/>`;
  parts += `<circle cx="${eye[0]}" cy="${eye[1]}" r="${eye[2]}" fill="#fff"/><circle cx="${eye[0] + 1}" cy="${eye[1]}" r="${eye[2] * .55}" fill="#14202c"/>`;

  return `<svg viewBox="0 0 200 100" xmlns="http://www.w3.org/2000/svg" role="img">
    <defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${back}"/><stop offset=".45" stop-color="${a.body}"/><stop offset="1" stop-color="${a.belly}"/></linearGradient>
    <clipPath id="c${id}"><path d="${body}"/></clipPath></defs>${parts}</svg>`;
}

function squid(a: SpeciesArt): string {
  const id = 'sp' + (++seq);
  let dots = '';
  [[50, 46], [66, 54], [80, 44], [96, 52], [110, 46], [60, 40], [88, 58]].forEach(([x, y]: number[]) => { dots += `<circle cx="${x}" cy="${y}" r="2.2" fill="${a.dots}" opacity=".6"/>`; });
  return `<svg viewBox="0 0 200 100" xmlns="http://www.w3.org/2000/svg" role="img">
    <defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a.fin}"/><stop offset=".5" stop-color="${a.body}"/><stop offset="1" stop-color="${a.belly}"/></linearGradient></defs>
    <path d="M8 50 L 40 28 L 48 50 L 40 72 Z" fill="${a.fin}"/>
    <path d="M22 50 C 40 32 110 34 132 40 Q 142 50 132 60 C 110 66 40 68 22 50 Z" fill="url(#g${id})"/>${dots}
    <g fill="none" stroke="${a.body}" stroke-width="3.2" stroke-linecap="round">
      <path d="M150 44 Q 170 36 186 38"/><path d="M152 48 Q 172 46 190 46"/><path d="M152 52 Q 172 56 190 56"/><path d="M150 56 Q 170 64 184 64"/>
    </g>
    <g fill="none" stroke="${a.fin}" stroke-width="2.2" stroke-linecap="round"><path d="M150 46 Q 176 24 198 28"/><path d="M150 54 Q 176 76 198 72"/></g>
    <ellipse cx="142" cy="50" rx="12" ry="11" fill="${a.body}"/>
    <circle cx="145" cy="46" r="5" fill="#fff"/><circle cx="146" cy="46" r="2.8" fill="#14202c"/>
  </svg>`;
}

function cuttle(a: SpeciesArt): string {
  const id = 'sp' + (++seq);
  let stripes = '';
  for (let i = 0; i < 7; i++) stripes += `<path d="M${42 + i * 14} 30 q 4 20 0 40" stroke="${a.dots}" stroke-width="2.4" fill="none" opacity=".45"/>`;
  return `<svg viewBox="0 0 200 100" xmlns="http://www.w3.org/2000/svg" role="img">
    <defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a.fin}"/><stop offset=".5" stop-color="${a.body}"/><stop offset="1" stop-color="${a.belly}"/></linearGradient>
    <clipPath id="c${id}"><ellipse cx="88" cy="50" rx="62" ry="27"/></clipPath></defs>
    <ellipse cx="88" cy="50" rx="68" ry="33" fill="${a.belly}" opacity=".8"/>
    <ellipse cx="88" cy="50" rx="62" ry="27" fill="url(#g${id})"/>
    <g clip-path="url(#c${id})">${stripes}</g>
    <ellipse cx="156" cy="50" rx="14" ry="15" fill="${a.body}"/>
    <g fill="none" stroke="${a.body}" stroke-width="4" stroke-linecap="round"><path d="M166 42 Q 182 36 194 40"/><path d="M168 48 Q 184 47 196 48"/><path d="M168 53 Q 184 55 196 58"/><path d="M166 58 Q 180 66 192 66"/></g>
    <circle cx="159" cy="45" r="5" fill="#fff"/><path d="M156 45 q 3 -3 6 0 q -3 3 -6 0" fill="#14202c"/>
  </svg>`;
}

function octopus(a: SpeciesArt): string {
  const id = 'sp' + (++seq);
  return `<svg viewBox="0 0 200 100" xmlns="http://www.w3.org/2000/svg" role="img">
    <defs><radialGradient id="g${id}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${a.belly}"/><stop offset="1" stop-color="${a.body}"/></radialGradient></defs>
    <g fill="none" stroke="${a.body}" stroke-width="7" stroke-linecap="round">
      <path d="M80 60 Q 100 90 130 84 Q 146 80 140 70"/><path d="M86 56 Q 120 70 150 60 Q 166 54 160 44"/>
      <path d="M74 64 Q 76 90 60 96"/><path d="M68 62 Q 50 84 30 82 Q 20 80 24 70"/><path d="M90 52 Q 130 46 168 30 Q 180 26 182 36"/>
    </g>
    <ellipse cx="70" cy="38" rx="36" ry="30" fill="url(#g${id})"/>
    <g fill="${a.dots}" opacity=".35"><circle cx="58" cy="24" r="3"/><circle cx="74" cy="20" r="2.5"/><circle cx="84" cy="30" r="3"/><circle cx="60" cy="40" r="2"/></g>
    <circle cx="78" cy="54" r="6" fill="#fff"/><circle cx="92" cy="50" r="6" fill="#fff"/>
    <rect x="75" y="53" width="6" height="2.4" rx="1" fill="#14202c"/><rect x="89" y="49" width="6" height="2.4" rx="1" fill="#14202c"/>
  </svg>`;
}

export function speciesArt(sp: Species | null | undefined): string {
  if (!sp) return genericArt();
  const a = sp.art;
  if (a.shape === 'squid') return squid(a);
  if (a.shape === 'cuttle') return cuttle(a);
  if (a.shape === 'octopus') return octopus(a);
  return fish(a, BODIES[a.shape] ? a.shape : 'fish');
}

export const genericArt = () => fish({ shape: 'fish', body: '#9fb6c6', belly: '#eef3f6', fin: '#6f8a9c', back: '#557386' }, 'fish');

export function findSpecies(name: string | null | undefined): Species | null {
  if (!name) return null;
  const n = normalize(name);
  return SPECIES.find(s => { const sn = normalize(s.name); return s.id === n || sn === n || sn.startsWith(n) || n.startsWith(s.id); }) || null;
}

export const artByName = (name: string | null | undefined) => speciesArt(findSpecies(name));
