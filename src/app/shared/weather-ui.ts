/* Componentes de meteo, sol y luna */
import { Component, computed, input, output } from '@angular/core';
import { FACTOR_NAMES } from '../core/forecast';
import { CurrentWx, DayForecast, FactorKey, SessionWeather, SolDay } from '../core/models';
import { beaufort, clamp, dayName, fmtDate, hhmm, isoDate, parseDate, round, trendLabel, weather, windDir } from '../core/utils';
import { ScorePill } from './ui';

@Component({
  selector: 'app-timeline',
  template: `
    <div class="timeline" [style.--sr]="sr() + '%'" [style.--ss]="ss() + '%'">
      @for (s of segs(); track $index) {
        <div class="seg" [class]="'seg ' + s.type" [style.left.%]="s.left" [style.width.%]="s.width" [title]="s.title"></div>
      }
      @if (now() !== null) { <div class="now" [style.left.%]="now()"></div> }
    </div>
    <div class="timeline-axis"><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>24h</span></div>
    <div class="legend"><span><i style="background:var(--accent)"></i>Periodo mayor</span><span><i style="background:var(--accent-2)"></i>Periodo menor</span><span><i style="background:#0b2545"></i>Noche</span></div>`
})
export class Timeline {
  readonly sol = input.required<SolDay>();
  private pct = (d: Date | null) => (d ? clamp((d.getHours() * 60 + d.getMinutes()) / 1440 * 100, 0, 100) : null);
  protected sr = computed(() => this.pct(this.sol().sunrise) ?? 30);
  protected ss = computed(() => this.pct(this.sol().sunset) ?? 75);
  protected now = computed(() => (this.sol().date === isoDate() ? this.pct(new Date()) : null));
  protected segs = computed(() => {
    const s = this.sol(), d0 = +parseDate(s.date, '00:00');
    return [...s.majors, ...s.minors].map(p => {
      const a = clamp((+p.start - d0) / 864e5 * 100, 0, 100), b = clamp((+p.end - d0) / 864e5 * 100, 0, 100);
      return { type: p.type, left: a, width: b - a, title: `${p.label} ${hhmm(p.start)}–${hhmm(p.end)}` };
    }).filter(x => x.width > 0);
  });
}

@Component({
  selector: 'app-periods',
  template: `
    <div class="periods">
      @for (p of all(); track p.label) {
        <div class="period" [class]="'period ' + p.type">
          <span class="p-type">{{ p.type === 'major' ? 'Mayor' : 'Menor' }}</span>
          <b>{{ fmt(p.start) }} – {{ fmt(p.end) }}</b><span class="muted small">{{ p.label }}</span>
        </div>
      } @empty { <p class="muted">Sin periodos solunares calculados.</p> }
    </div>`
})
export class Periods {
  readonly sol = input.required<SolDay>();
  protected all = computed(() => [...this.sol().majors, ...this.sol().minors].sort((a, b) => +a.start - +b.start));
  protected fmt = hhmm;
}

@Component({
  selector: 'app-sun-moon',
  template: `
    <div class="metrics">
      <div class="metric"><div class="m-label">🌅 Amanecer</div><div class="m-val">{{ fmt(sol().sunrise) }}</div></div>
      <div class="metric"><div class="m-label">🌇 Atardecer</div><div class="m-val">{{ fmt(sol().sunset) }}</div></div>
      <div class="metric"><div class="m-label">Luna</div><div class="m-val">{{ sol().moon.emoji }} {{ sol().moon.illum }}%</div><div class="m-sub">{{ sol().moon.name }}</div></div>
      <div class="metric"><div class="m-label">Sale / se pone</div><div class="m-val" style="font-size:1.05rem">{{ sol().moonrise ? fmt(sol().moonrise) : '—' }} / {{ sol().moonset ? fmt(sol().moonset) : '—' }}</div></div>
    </div>`
})
export class SunMoon {
  readonly sol = input.required<SolDay>();
  protected fmt = hhmm;
}

type AnyWx = Partial<CurrentWx> & Partial<SessionWeather>;
@Component({
  selector: 'app-weather-metrics',
  template: `
    <div class="metrics">
      @for (m of items(); track m.label) {
        <div class="metric"><div class="m-label">{{ m.label }}</div><div class="m-val">{{ m.value }}</div>@if (m.sub) {<div class="m-sub">{{ m.sub }}</div>}</div>
      } @empty { <p class="muted">Sin datos meteorológicos.</p> }
    </div>`
})
export class WeatherMetrics {
  readonly w = input<AnyWx | null>(null);
  protected items = computed(() => {
    const w = this.w();
    if (!w) return [];
    const wx = weather(w.code);
    const sst = w.sst ?? w.waterTemp;
    const out: { label: string; value: string; sub?: string }[] = [];
    if (w.code != null || w.temp != null) out.push({ label: 'Cielo', value: `${wx.icon} ${w.temp != null ? round(w.temp, 1) + 'º' : ''}`, sub: wx.text });
    if (w.wind != null) out.push({ label: 'Viento', value: `${Math.round(w.wind)} km/h`, sub: `${windDir(w.windDir)} · rachas ${Math.round(w.gust ?? 0)} · ${beaufort(w.wind)}` });
    if (w.pressure != null) out.push({ label: 'Presión', value: `${Math.round(w.pressure)} hPa`, sub: w.trend ? `Tendencia: ${w.trend}` : trendLabel(w.pTrend) + (w.pTrend != null ? ` (${w.pTrend > 0 ? '+' : ''}${round(w.pTrend, 1)} en 3 h)` : '') });
    if (w.waves != null) out.push({ label: 'Oleaje', value: `${round(w.waves, 1)} m`, sub: `${w.wavePeriod ? round(w.wavePeriod, 1) + ' s · ' : ''}${windDir(w.waveDir)}` });
    if (sst != null) out.push({ label: 'Agua', value: `${round(sst, 1)}º`, sub: 'Temperatura superficie' });
    if (w.hum != null) out.push({ label: 'Humedad', value: `${Math.round(w.hum)}%`, sub: `Nubes ${w.cloud ?? '—'}%` });
    if (w.precip != null) out.push({ label: 'Lluvia', value: `${round(w.precip, 1)} mm` });
    return out;
  });
}

@Component({
  selector: 'app-day-strip',
  imports: [ScorePill],
  template: `
    <div class="days">
      @for (d of view(); track d.date; let i = $index) {
        <button class="day" [class.active]="i === active()" (click)="select.emit(i)">
          <span class="d-name">{{ d.name }}</span>
          <span class="d-date">{{ d.short }}</span>
          <span class="d-icon">{{ d.icon }}</span>
          <app-score [score]="d.score" />
          <span class="d-bar"><i [style.width.%]="d.score"></i></span>
          <span class="small muted">{{ d.moon }} {{ d.tmax }}</span>
        </button>
      }
    </div>`
})
export class DayStrip {
  readonly days = input.required<DayForecast[]>();
  readonly active = input(-1);
  readonly select = output<number>();
  protected view = computed(() => this.days().map((d, i) => ({
    date: d.date, name: i === 0 ? 'Hoy' : dayName(d.date), short: fmtDate(d.date, { day: 'numeric', month: 'short' }),
    icon: weather(d.code).icon, score: d.score, moon: d.sol.moon.emoji, tmax: d.tmax != null ? Math.round(d.tmax) + 'º' : ''
  })));
}

@Component({
  selector: 'app-factor-bars',
  template: `
    <div class="factor-list">
      @for (f of rows(); track f.name) {
        <div class="factor"><span class="f-name">{{ f.name }}</span><span class="f-bar"><i [style.width.%]="f.v"></i></span><span class="small">{{ f.v }}</span></div>
      }
    </div>`
})
export class FactorBars {
  readonly factors = input.required<Record<FactorKey, number | null>>();
  protected rows = computed(() => (Object.entries(this.factors()) as [FactorKey, number | null][])
    .filter(([, v]) => v != null).map(([k, v]) => ({ name: FACTOR_NAMES[k], v: Math.round(v! * 100) })));
}
