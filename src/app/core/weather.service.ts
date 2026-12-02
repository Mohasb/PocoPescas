/*
 * Meteorología y mar con Open-Meteo (gratis, sin API key, CORS ok).
 *  - Previsión: api.open-meteo.com · Mar: marine-api.open-meteo.com
 *  - Histórico: archive-api.open-meteo.com · Lugares: geocoding-api.open-meteo.com
 */
import { Injectable } from '@angular/core';
import { CurrentWx, DayWx, ForecastWx, HourWx, Loc, SessionWeather } from './models';
import { isoDate, pad, parseDate, round, trendKey } from './utils';

const TTL = 30 * 60 * 1000;
const HOURLY = 'temperature_2m,relative_humidity_2m,pressure_msl,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m,precipitation,weather_code';
const MARINE_FULL = 'wave_height,wave_direction,wave_period,sea_surface_temperature,sea_level_height_msl';
const MARINE_BASIC = 'wave_height,wave_direction,wave_period,sea_surface_temperature';
const co = (lat: number, lng: number) => `latitude=${lat.toFixed(3)}&longitude=${lng.toFixed(3)}`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;

@Injectable({ providedIn: 'root' })
export class WeatherService {
  private async getJSON(url: string, cache = true): Promise<Json> {
    const ck = 'pp:wx:' + url;
    if (cache) {
      try {
        const c = JSON.parse(sessionStorage.getItem(ck) || 'null');
        if (c && Date.now() - c.t < TTL) return c.d;
      } catch { /* ignorar */ }
    }
    const r = await fetch(url);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    if (d.error) throw new Error(d.reason || 'Error de la API');
    if (cache) { try { sessionStorage.setItem(ck, JSON.stringify({ t: Date.now(), d })); } catch { /* lleno */ } }
    return d;
  }

  private async marine(lat: number, lng: number, extra: string): Promise<Json | null> {
    try { return await this.getJSON(`https://marine-api.open-meteo.com/v1/marine?${co(lat, lng)}&hourly=${MARINE_FULL}&timezone=auto&${extra}`); }
    catch {
      try { return await this.getJSON(`https://marine-api.open-meteo.com/v1/marine?${co(lat, lng)}&hourly=${MARINE_BASIC}&timezone=auto&${extra}`); }
      catch { return null; }
    }
  }

  private merge(w: Json, m: Json | null): HourWx[] {
    const H = w.hourly, M = m?.hourly;
    const idx: Record<string, number> = {};
    M?.time?.forEach((t: string, i: number) => (idx[t] = i));
    const out: HourWx[] = H.time.map((t: string, i: number) => {
      const j = idx[t];
      const mv = (k: string) => (M && j != null && M[k] ? M[k][j] : null);
      return {
        time: t, date: t.slice(0, 10), hour: +t.slice(11, 13),
        temp: H.temperature_2m[i], hum: H.relative_humidity_2m[i], pressure: H.pressure_msl[i], cloud: H.cloud_cover[i],
        wind: H.wind_speed_10m[i], windDir: H.wind_direction_10m[i], gust: H.wind_gusts_10m[i], precip: H.precipitation[i], code: H.weather_code[i],
        pop: H.precipitation_probability?.[i] ?? null,
        waves: mv('wave_height'), waveDir: mv('wave_direction'), wavePeriod: mv('wave_period'), sst: mv('sea_surface_temperature'), seaLevel: mv('sea_level_height_msl'),
        pTrend: null, seaTrend: null
      };
    });
    out.forEach((h, i) => {
      const p3 = out[i - 3], p1 = out[i - 1];
      h.pTrend = p3 && h.pressure != null && p3.pressure != null ? h.pressure - p3.pressure : null;
      h.seaTrend = p1 && h.seaLevel != null && p1.seaLevel != null ? h.seaLevel - p1.seaLevel : null;
    });
    return out;
  }

  /** Previsión de 7 días por horas, con datos marinos si el punto es costero */
  async forecast(loc: Loc): Promise<ForecastWx> {
    const { lat, lng } = loc;
    const daily = 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant';
    const url = `https://api.open-meteo.com/v1/forecast?${co(lat, lng)}&hourly=${HOURLY},precipitation_probability&daily=${daily}&current=temperature_2m,relative_humidity_2m,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code,cloud_cover,precipitation&timezone=auto&forecast_days=7&past_days=1`;
    const [w, m] = await Promise.all([this.getJSON(url), this.marine(lat, lng, 'forecast_days=7&past_days=1')]);
    const hourly = this.merge(w, m);
    const D = w.daily, today = isoDate();
    const days: DayWx[] = D.time.map((d: string, i: number) => ({
      date: d, code: D.weather_code[i], tmax: D.temperature_2m_max[i], tmin: D.temperature_2m_min[i],
      sunrise: D.sunrise[i], sunset: D.sunset[i], precip: D.precipitation_sum[i], pop: D.precipitation_probability_max?.[i],
      windMax: D.wind_speed_10m_max[i], gustMax: D.wind_gusts_10m_max[i], windDir: D.wind_direction_10m_dominant[i],
      waveMax: null, sst: null
    })).filter((d: DayWx) => d.date >= today);
    days.forEach(d => {
      const hs = hourly.filter(h => h.date === d.date);
      const wv = hs.map(h => h.waves).filter((v): v is number => v != null);
      const st = hs.map(h => h.sst).filter((v): v is number => v != null);
      d.waveMax = wv.length ? Math.max(...wv) : null;
      d.sst = st.length ? st.reduce((a, b) => a + b, 0) / st.length : null;
    });
    const key = `${today}T${pad(new Date().getHours())}`;
    const nowH = hourly.find(h => h.time.startsWith(key)) || hourly[0];
    const c = w.current || {};
    const current: CurrentWx = {
      temp: c.temperature_2m ?? nowH.temp, hum: c.relative_humidity_2m ?? nowH.hum, pressure: c.pressure_msl ?? nowH.pressure,
      wind: c.wind_speed_10m ?? nowH.wind, windDir: c.wind_direction_10m ?? nowH.windDir, gust: c.wind_gusts_10m ?? nowH.gust,
      code: c.weather_code ?? nowH.code, cloud: c.cloud_cover ?? nowH.cloud, precip: c.precipitation ?? nowH.precip,
      pTrend: nowH.pTrend, waves: nowH.waves, waveDir: nowH.waveDir, wavePeriod: nowH.wavePeriod, sst: nowH.sst, seaLevel: nowH.seaLevel
    };
    return { lat, lng, hourly: hourly.filter(h => h.date >= today), days, current, marine: !!m?.hourly };
  }

  /** Condiciones en una fecha/hora concretas (autorrelleno de sesiones) */
  async at(lat: number, lng: number, dateISO: string, time = '12:00'): Promise<SessionWeather> {
    const d = parseDate(dateISO);
    const prev = new Date(d); prev.setDate(prev.getDate() - 1);
    const start = isoDate(prev), end = dateISO;
    const daysAgo = (Date.now() - +d) / 86400000;
    let w: Json;
    if (daysAgo > 80) w = await this.getJSON(`https://archive-api.open-meteo.com/v1/archive?${co(lat, lng)}&hourly=${HOURLY}&timezone=auto&start_date=${start}&end_date=${end}`);
    else if (daysAgo > -15) w = await this.getJSON(`https://api.open-meteo.com/v1/forecast?${co(lat, lng)}&hourly=${HOURLY}&timezone=auto&start_date=${start}&end_date=${end}`);
    else throw new Error('Solo hay previsión para los próximos 15 días');
    const m = await this.marine(lat, lng, `start_date=${start}&end_date=${end}`);
    const hourly = this.merge(w, m);
    const hh = pad(+String(time || '12:00').slice(0, 2));
    const h = hourly.find(x => x.time === `${dateISO}T${hh}:00`) || hourly.filter(x => x.date === dateISO)[12];
    if (!h || h.temp == null) throw new Error('Sin datos para esa fecha');
    return {
      temp: round(h.temp, 1), hum: h.hum, pressure: round(h.pressure, 1), pTrend: round(h.pTrend, 1),
      trend: trendKey(h.pTrend) as SessionWeather['trend'], cloud: h.cloud, wind: round(h.wind), windDir: h.windDir, gust: round(h.gust),
      precip: h.precip, code: h.code, waves: round(h.waves, 1), wavePeriod: round(h.wavePeriod, 1), waterTemp: round(h.sst, 1), auto: true
    };
  }

  async geocode(q: string): Promise<Loc[]> {
    const d = await this.getJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=es&format=json`, false);
    return (d.results || []).map((r: Json) => ({ name: [r.name, r.admin2 || r.admin1, r.country_code].filter(Boolean).join(', '), lat: r.latitude, lng: r.longitude }));
  }
}
