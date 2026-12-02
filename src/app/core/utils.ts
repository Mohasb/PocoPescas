/* Funciones puras de utilidad */

export const pad = (n: number) => String(n).padStart(2, '0');
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const round = (v: number | null | undefined, d = 0): number | null =>
  v == null || isNaN(v) ? null : Math.round(v * 10 ** d) / 10 ** d;
export const num = (v: unknown): number | null => {
  if (v === '' || v == null) return null;
  const n = parseFloat(String(v).replace(',', '.'));
  return isNaN(n) ? null : n;
};
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const isoDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const hhmm = (d: Date | null | undefined) => (d && !isNaN(+d) ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : '--:--');
export const parseDate = (iso: string, time = '12:00') => new Date(`${iso}T${time || '12:00'}`);
export const fmtDate = (iso: string | Date, opts?: Intl.DateTimeFormatOptions) =>
  (typeof iso === 'string' ? parseDate(iso) : iso).toLocaleDateString('es-ES', opts || { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
export const dayName = (iso: string, short = true) => parseDate(iso).toLocaleDateString('es-ES', { weekday: short ? 'short' : 'long' });
export const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
export const MONTHS_LONG = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

const WMO: Record<number, [string, string]> = {
  0: ['Despejado', '☀️'], 1: ['Casi despejado', '🌤️'], 2: ['Parcialmente nuboso', '⛅'], 3: ['Nublado', '☁️'],
  45: ['Niebla', '🌫️'], 48: ['Niebla con escarcha', '🌫️'],
  51: ['Llovizna débil', '🌦️'], 53: ['Llovizna', '🌦️'], 55: ['Llovizna intensa', '🌧️'], 56: ['Llovizna helada', '🌧️'], 57: ['Llovizna helada', '🌧️'],
  61: ['Lluvia débil', '🌦️'], 63: ['Lluvia', '🌧️'], 65: ['Lluvia fuerte', '🌧️'], 66: ['Lluvia helada', '🌧️'], 67: ['Lluvia helada', '🌧️'],
  71: ['Nieve débil', '🌨️'], 73: ['Nieve', '🌨️'], 75: ['Nieve fuerte', '❄️'], 77: ['Granizo fino', '🌨️'],
  80: ['Chubascos', '🌦️'], 81: ['Chubascos', '🌧️'], 82: ['Chubascos fuertes', '⛈️'], 85: ['Chubascos de nieve', '🌨️'], 86: ['Chubascos de nieve', '🌨️'],
  95: ['Tormenta', '⛈️'], 96: ['Tormenta con granizo', '⛈️'], 99: ['Tormenta con granizo', '⛈️']
};
export const weather = (code: number | null | undefined) => {
  const w = (code != null && WMO[code]) || ['—', '🌡️'];
  return { text: w[0], icon: w[1] };
};
export const DIRS: [string, number][] = [['N', 0], ['NE', 45], ['E', 90], ['SE', 135], ['S', 180], ['SO', 225], ['O', 270], ['NO', 315]];
export const windDir = (deg: number | null | undefined) => (deg == null ? '—' : DIRS[Math.round((deg % 360) / 45) % 8][0]);
export const beaufort = (kmh: number | null | undefined) => {
  if (kmh == null) return '';
  const t = [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118];
  const names = ['Calma', 'Ventolina', 'Flojito', 'Flojo', 'Bonancible', 'Fresquito', 'Fresco', 'Frescachón', 'Temporal', 'Temporal fuerte', 'Temporal duro', 'Temporal muy duro', 'Huracán'];
  const i = t.findIndex(x => kmh < x);
  return names[i < 0 ? 12 : i];
};
export const trendLabel = (dp: number | null | undefined) => {
  if (dp == null) return '—';
  if (dp <= -1.5) return 'Bajando rápido';
  if (dp <= -0.4) return 'Bajando';
  if (dp < 0.4) return 'Estable';
  if (dp < 1.5) return 'Subiendo';
  return 'Subiendo rápido';
};
export const trendKey = (dp: number | null | undefined) => (dp == null ? null : dp <= -0.4 ? 'bajando' : dp < 0.4 ? 'estable' : 'subiendo');

export const level = (score: number) => (score >= 80 ? 5 : score >= 65 ? 4 : score >= 50 ? 3 : score >= 35 ? 2 : 1);
export const levelText = (score: number) => ['', 'Baja', 'Regular', 'Buena', 'Muy buena', 'Excelente'][level(score)];
export const stars = (n: number) => { n = Math.round(n || 0); return '★'.repeat(n) + '☆'.repeat(5 - n); };
export const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
export const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export function resizeImage(file: File, max = 1280, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function download(filename: string, text: string, type = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function geolocate(): Promise<{ lat: number; lng: number }> {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error('Geolocalización no disponible'));
    navigator.geolocation.getCurrentPosition(p => res({ lat: p.coords.latitude, lng: p.coords.longitude }), rej,
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
  });
}

/** Generador pseudoaleatorio determinista (datos de ejemplo) */
export function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
