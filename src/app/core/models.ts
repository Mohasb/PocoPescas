/* Modelos de datos de POCOPESCAS */

export type LightPeriod = 'alba' | 'dia' | 'ocaso' | 'noche';
export type MoonPref = 'dark' | 'full' | 'any';
export type WavesPref = 'calm' | 'moved' | 'any';
export type PressureTrend = 'bajando' | 'estable' | 'subiendo';

export interface User {
  username: string;
  password: string;
  name: string;
  avatar?: string;
  demo?: boolean;
}
export type PublicUser = Omit<User, 'password'> & { id?: string; email?: string };

export interface SpeciesArt {
  shape: 'fish' | 'tall' | 'long' | 'eel' | 'squid' | 'cuttle' | 'octopus';
  body: string; belly: string; fin: string; back?: string; dots?: string;
  bars?: number; stripes?: number; stripeColor?: string; spot?: boolean; wave?: boolean; band?: string; mask?: string;
}

export interface Species {
  id: string; name: string; sci: string; group: string;
  minSize: number | null; minSizeNote?: string;
  months: number[];
  hours: Record<LightPeriod, number>;
  moon: MoonPref; waves: WavesPref; water: [number, number];
  techniques: string[]; baits: string[];
  desc: string; tips: string;
  art: SpeciesArt;
}

export interface Article {
  id: string; title: string; subtitle: string; date: string; readMin: number;
  tags: string[]; cover: string; featured?: boolean; body: string;
}

export interface PublicSpot { name: string; lat: number; lng: number; type: string; note: string; }

export interface Spot { id: string; name: string; lat: number; lng: number; type: string; notes: string; }

export interface Loc { name: string; lat: number; lng: number; spotId?: string | null; }

export interface SessionWeather {
  temp?: number | null; hum?: number | null; pressure?: number | null; pTrend?: number | null;
  trend?: PressureTrend | null; cloud?: number | null; wind?: number | null; windDir?: number | null;
  gust?: number | null; precip?: number | null; code?: number | null; waves?: number | null;
  wavePeriod?: number | null; waterTemp?: number | null; auto?: boolean;
}

export interface Catch {
  id: string; species: string; count: number;
  length: number | null; weight: number | null;
  released: boolean; lure: string; photo: string | null;
}

export interface Gear { rod?: string; reel?: string; line?: string; leader?: string; lure?: string; bait?: string; }

export interface Session {
  id: string; date: string; start: string; end: string;
  spotId: string | null; spotName: string; lat: number | null; lng: number | null;
  modality: string; gear: Gear; weather: SessionWeather;
  catches: Catch[]; photos: string[]; notes: string; rating: number;
  created?: string; updated?: string; demo?: boolean;
}

export interface GearItem { id: string; cat: string; name: string; notes: string; }

export interface Settings { activeLoc: Loc; targetSpecies: string; }

export interface UserData {
  version: number;
  sessions: Session[];
  spots: Spot[];
  gear: GearItem[];
  settings: Settings;
  seeded: boolean;
  /** Fecha de la última modificación (resolución de conflictos al sincronizar) */
  updatedAt?: string;
}

/* ---- Meteorología ---- */
export interface HourWx {
  time: string; date: string; hour: number;
  temp: number | null; hum: number | null; pressure: number | null; cloud: number | null;
  wind: number | null; windDir: number | null; gust: number | null; precip: number | null; code: number | null;
  pop?: number | null;
  waves: number | null; waveDir: number | null; wavePeriod: number | null; sst: number | null; seaLevel: number | null;
  pTrend: number | null; seaTrend: number | null;
}
export interface DayWx {
  date: string; code: number; tmax: number; tmin: number; sunrise: string; sunset: string;
  precip: number; pop?: number; windMax: number; gustMax: number; windDir: number;
  waveMax: number | null; sst: number | null;
}
export interface CurrentWx {
  temp: number | null; hum: number | null; pressure: number | null; wind: number | null; windDir: number | null;
  gust: number | null; code: number | null; cloud: number | null; precip: number | null; pTrend: number | null;
  waves: number | null; waveDir: number | null; wavePeriod: number | null; sst: number | null; seaLevel: number | null;
}
export interface ForecastWx { lat: number; lng: number; hourly: HourWx[]; days: DayWx[]; current: CurrentWx; marine: boolean; }

/* ---- Solunar ---- */
export interface MoonInfo { phase: number; fraction: number; illum: number; name: string; emoji: string; key: number; }
export interface SolPeriod { type: 'major' | 'minor'; label: string; center: Date; start: Date; end: Date; }
export interface SolDay {
  date: string; moon: MoonInfo;
  sunrise: Date | null; sunset: Date | null;
  moonrise: Date | null; moonset: Date | null;
  majors: SolPeriod[]; minors: SolPeriod[];
}

/* ---- Previsión ---- */
export type FactorKey = 'solunar' | 'luz' | 'luna' | 'presion' | 'viento' | 'mar' | 'lluvia' | 'temporada';
export interface PersonalFactor { mult: number; n: number; active: boolean; }
export interface HourScore extends Partial<HourWx> {
  time: string; date: string; hour: number;
  score: number; factors: Record<FactorKey, number | null>; period: LightPeriod; personal: PersonalFactor;
}
export interface BestWindow { score: number; start: string; end: string; date: string; hour: number; }
export interface DayForecast extends DayWx { sol: SolDay; hours: HourScore[]; score: number; best: BestWindow | null; }
export interface Forecast { profileName: string; profileId: string; days: DayForecast[]; now: HourScore | null; best: BestWindow | null; }

/* ---- Hábitos ---- */
export interface Features {
  light: LightPeriod; moon: string; trend: string | null; wind: string | null; waves: string | null;
  season: string; modality: string | null; spot: string | null; lure: string[];
}
export interface Tip { key: string; value: string; pct: number; n: number; label: string; icon: string; positive: boolean; mean: number; }
