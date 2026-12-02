/* Previsión: 7 días por horas + calendario solunar mensual */
import { Component, computed, inject, input, linkedSignal, resource, signal } from '@angular/core';
import { ChartConfiguration } from 'chart.js';
import { SPECIES } from '../data/species';
import { buildForecast, calendarDay, fmtWindow } from '../core/forecast';
import { InsightsService } from '../core/insights.service';
import { DayForecast } from '../core/models';
import { StoreService } from '../core/store.service';
import { UiService } from '../core/ui.service';
import { MONTHS_LONG, cssVar, dayName, fmtDate, isoDate, level, levelText, pad, parseDate, round, weather, windDir } from '../core/utils';
import { WeatherService } from '../core/weather.service';
import { ChartView } from '../shared/chart';
import { Gauge, Icon, Modal, ScorePill } from '../shared/ui';
import { DayStrip, FactorBars, Periods, SunMoon, Timeline } from '../shared/weather-ui';

@Component({
  selector: 'app-forecast',
  imports: [Gauge, Icon, Modal, ScorePill, DayStrip, FactorBars, Periods, SunMoon, Timeline, ChartView],
  template: `
    <div class="page-head">
      <div><h1>Previsión de pesca</h1><p>Índice de actividad combinando meteo, mar, luna, sol y tus hábitos.</p></div>
      <div class="row">
        <button class="btn btn-ghost" (click)="ui.locationPickerOpen.set(true)"><app-icon name="pin" [size]="16" /> {{ store.activeLoc().name }}</button>
        <select style="width:auto" aria-label="Especie objetivo" [value]="target()" (change)="setTarget($any($event.target).value)">
          <option value="">🎯 General (todas)</option>
          @for (s of species; track s.id) { <option [value]="s.id" [selected]="s.id === target()">{{ s.name }}</option> }
        </select>
      </div>
    </div>
    <div class="tabs" role="tablist">
      <button [class.active]="tab() === 'dias'" (click)="tab.set('dias')">7 días</button>
      <button [class.active]="tab() === 'cal'" (click)="tab.set('cal')">Calendario solunar</button>
    </div>

    @if (tab() === 'dias') {
      @if (fc(); as f) {
        @let d = day()!;
        <app-day-strip [days]="f.days" [active]="dayIdx()" (select)="dayIdx.set($event)" />
        <div class="layout-2 mt">
          <div>
            <div class="card">
              <div class="row" style="gap:20px;align-items:center">
                <app-gauge [score]="d.score" />
                <div style="flex:1;min-width:220px">
                  <h2 style="text-transform:capitalize;margin-bottom:.2rem">{{ dayTitle() }}</h2>
                  <div class="muted">{{ wxIcon(d.code) }} {{ wxText(d.code) }} · {{ r(d.tmin) }}º / {{ r(d.tmax) }}º · 🌬️ máx {{ r(d.windMax) }} km/h {{ dir(d.windDir) }}
                    @if (d.waveMax != null) { · 🌊 {{ r1(d.waveMax) }} m } @if (d.sst != null) { · 🌡️ agua {{ r1(d.sst) }}º }</div>
                  <div class="mt row">
                    <span class="tag accent">⭐ Mejor franja: {{ win(d.best) }} ({{ r(d.best?.score || 0) }})</span>
                    <span class="tag">🎯 {{ f.profileName }}</span>
                    @if (d.hours[0]?.personal?.active) { <span class="tag ok">🧠 Personalizado ({{ d.hours[0].personal.n }} sesiones)</span> }
                  </div>
                  <p class="mt small">{{ verdict() }}</p>
                </div>
              </div>
            </div>
            <div class="card">
              <div class="card-title"><h3>Actividad por horas</h3><span class="muted small">0 – 100</span></div>
              <app-chart [config]="activityChart()" label="Índice de actividad por hora" />
              <div class="legend"><span><i style="background:var(--act-1)"></i>Baja</span><span><i style="background:var(--act-2)"></i>Regular</span><span><i style="background:var(--act-3)"></i>Buena</span><span><i style="background:var(--act-4)"></i>Muy buena</span><span><i style="background:var(--act-5)"></i>Excelente</span></div>
            </div>
            @if (tideChart(); as tc) {
              <div class="card">
                <div class="card-title"><h3>Nivel del mar (marea)</h3><span class="muted small">metros sobre el nivel medio</span></div>
                <app-chart [config]="tc" [short]="true" label="Nivel del mar por hora" />
                <p class="muted small" style="margin:.5rem 0 0">En el Mediterráneo las mareas son pequeñas, pero los cambios de nivel generan corriente: llenante y vaciante suelen activar la pesca.</p>
              </div>
            }
            <div class="card">
              <div class="card-title"><h3>Detalle horario</h3></div>
              <div class="table-wrap"><table class="tbl">
                <thead><tr><th>Hora</th><th>Índice</th><th>Cielo</th><th>Temp.</th><th>Viento</th><th>Rachas</th><th>Presión</th>@if (hasWaves()) {<th>Olas</th>}<th>Lluvia</th></tr></thead>
                <tbody>
                  @for (h of d.hours; track h.time) {
                    <tr [class.hl]="dayIdx() === 0 && h.hour === nowHour">
                      <td><b>{{ p(h.hour) }}:00</b></td><td><app-score [score]="h.score" /></td><td [title]="wxText(h.code)">{{ wxIcon(h.code) }}</td>
                      <td>{{ r(h.temp) }}º</td><td>{{ r(h.wind) }} {{ dir(h.windDir) }}</td><td>{{ r(h.gust) }}</td>
                      <td>{{ r(h.pressure) }} <span class="muted small">{{ arrow(h.pTrend) }}</span></td>
                      @if (hasWaves()) { <td>{{ h.waves != null ? r1(h.waves) + ' m' : '—' }}</td> }
                      <td>{{ h.precip ? r1(h.precip) + ' mm' : '—' }} @if (h.pop) {<span class="muted small">{{ h.pop }}%</span>}</td>
                    </tr>
                  }
                </tbody>
              </table></div>
            </div>
          </div>
          <div>
            <div class="card">
              <div class="card-title"><h3>Sol y luna</h3></div>
              <app-timeline [sol]="d.sol" />
              <div class="mt"><app-sun-moon [sol]="d.sol" /></div>
              <h4 class="mt">Periodos solunares</h4>
              <app-periods [sol]="d.sol" />
            </div>
            @if (bestHour(); as bh) {
              <div class="card">
                <div class="card-title"><h3>¿Por qué a las {{ p(bh.hour) }}:00?</h3></div>
                <p class="small muted">Puntuación de cada factor en la mejor hora del día (100 = ideal).</p>
                <app-factor-bars [factors]="bh.factors" />
                @if (bh.personal.active) { <p class="small mt">🧠 Tu historial ajusta el índice ×{{ r2(bh.personal.mult) }}</p> }
              </div>
            }
            <div class="card">
              <div class="card-title"><h3>🐟 En temporada</h3></div>
              <div class="chips">@for (s of inSeason(); track s.id) { <button class="chip" [class.active]="s.id === target()" (click)="setTarget(s.id === target() ? '' : s.id)">{{ s.name }}</button> }</div>
              <p class="small muted mt">Toca una especie para ver la previsión específica.</p>
            </div>
            <p class="footer-note">Meteorología y mar: <a href="https://open-meteo.com" target="_blank" rel="noopener">Open-Meteo</a>. El índice es orientativo.</p>
          </div>
        </div>
      } @else if (wx.isLoading()) {
        <div class="loading-box"><span class="spinner"></span> Consultando Open-Meteo…</div>
      } @else {
        <div class="card empty"><div class="big">📡</div><p>No se pudo cargar la previsión meteorológica.</p>
          <p>Mientras tanto puedes consultar el <b>calendario solunar</b>, que funciona sin conexión.</p>
          <button class="btn btn-primary" (click)="tab.set('cal')">Ver calendario</button></div>
      }
    } @else {
      <div class="card">
        <div class="card-title">
          <button class="btn btn-ghost btn-sm" (click)="moveMonth(-1)">←</button>
          <h2>{{ calTitle() }}</h2>
          <button class="btn btn-ghost btn-sm" (click)="moveMonth(1)">→</button>
        </div>
        <div class="cal">
          @for (x of dows; track x) { <div class="dow">{{ x }}</div> }
          @for (c of calendar(); track $index) {
            @if (c) {
              <button class="cell" [class.today]="c.date === todayIso" (click)="openCalDay(c.date)">
                <span class="row between"><span class="n">{{ c.n }}</span><span class="mo">{{ c.moon }}</span></span>
                <app-score [score]="c.score" />
                @if (c.caught !== null) { <span class="has small">🎣 {{ c.caught }}</span> }
              </button>
            } @else { <div class="cell out"></div> }
          }
        </div>
        <p class="muted small mt">Índice a largo plazo solo con luna, sol y temporada. 🎣 = capturas registradas ese día. Toca un día para ver sus periodos.</p>
      </div>
    }

    @if (calDetail(); as cd) {
      <app-modal [title]="calDetailTitle()" (closed)="calDetail.set(null)">
        <div class="row" style="gap:16px"><app-gauge [score]="cd.score" [small]="true" /><div><b>Mejor franja: {{ win(cd.best) }}</b><div class="muted small">Sin meteo: solo luna, sol y temporada</div></div></div>
        <div class="mt"><app-timeline [sol]="cd.sol" /></div>
        <div class="mt"><app-sun-moon [sol]="cd.sol" /></div>
        <h4 class="mt">Periodos</h4><app-periods [sol]="cd.sol" />
      </app-modal>
    }`
})
export class ForecastPage {
  /** ?dia=N (enlazado desde el inicio) */
  readonly dia = input<string>();
  protected store = inject(StoreService);
  protected ui = inject(UiService);
  private weather = inject(WeatherService);
  private insights = inject(InsightsService);

  protected species = SPECIES;
  protected dows = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  protected todayIso = isoDate();
  protected nowHour = new Date().getHours();
  protected r = (v: number | null | undefined) => Math.round(v ?? 0);
  protected r1 = (v: number | null | undefined) => round(v, 1);
  protected r2 = (v: number) => round(v, 2);
  protected p = pad;
  protected dir = windDir;
  protected win = fmtWindow;
  protected wxIcon = (c: number | null | undefined) => weather(c).icon;
  protected wxText = (c: number | null | undefined) => weather(c).text;
  protected arrow = (t: number | null | undefined) => (t == null ? '' : t <= -0.4 ? '↘' : t >= 0.4 ? '↗' : '→');

  protected tab = signal<'dias' | 'cal'>('dias');
  protected dayIdx = linkedSignal(() => +(this.dia() ?? 0) || 0);
  protected target = computed(() => this.store.settings().targetSpecies);
  protected wx = resource({ params: () => this.store.activeLoc(), loader: ({ params }) => this.weather.forecast(params) });
  protected fc = computed(() => (this.wx.hasValue() ? buildForecast(this.wx.value(), this.target(), f => this.insights.personalFactor(f)) : null));
  protected day = computed<DayForecast | null>(() => { const f = this.fc(); return f ? f.days[Math.min(this.dayIdx(), f.days.length - 1)] : null; });
  protected dayTitle = computed(() => { const d = this.day()!; return `${this.dayIdx() === 0 ? 'Hoy' : dayName(d.date, false)}, ${fmtDate(d.date, { day: 'numeric', month: 'long' })}`; });
  protected hasWaves = computed(() => !!this.day()?.hours.some(h => h.waves != null));
  protected bestHour = computed(() => { const d = this.day(); return d?.best ? d.hours.find(h => h.time === d.best!.start) ?? null : null; });
  protected inSeason = computed(() => { const m = this.day() ? parseDate(this.day()!.date).getMonth() : new Date().getMonth(); return SPECIES.filter(s => s.months[m] >= 0.8).slice(0, 8); });

  protected verdict = computed(() => {
    const d = this.day()!, f = this.fc()!;
    const parts = [['', 'Día flojo: mejor dedicarlo a preparar el material 🧰.', 'Día regular: aprovecha la mejor franja.', 'Buen día para pescar.', '¡Muy buen día! Merece la pena salir.', '¡Día excelente! Prepara las cañas 🎣'][level(d.score)]];
    if (d.windMax > 35) parts.push('Ojo con el viento fuerte.');
    if (d.waveMax != null && d.waveMax > 2) parts.push('Mar de fondo importante: precaución en rocas y escolleras.');
    if (d.precip > 5) parts.push('Se esperan lluvias.');
    if (d.sol.majors[0]) parts.push(`Periodo mayor a las ${d.sol.majors[0].center.getHours()}:${pad(d.sol.majors[0].center.getMinutes())}.`);
    if (f.profileId) {
      const sp = SPECIES.find(s => s.id === f.profileId)!, m = parseDate(d.date).getMonth();
      parts.push(sp.months[m] >= 0.8 ? `${sp.name}: temporada alta.` : sp.months[m] < 0.4 ? `${sp.name}: fuera de su mejor época.` : '');
    }
    return parts.filter(Boolean).join(' ');
  });

  protected activityChart = computed<ChartConfiguration>(() => {
    this.ui.theme();
    const d = this.day()!;
    const lv = [1, 2, 3, 4, 5].map(i => cssVar('--act-' + i));
    const text2 = cssVar('--text-2'), border = cssVar('--border');
    return {
      type: 'bar',
      data: { labels: d.hours.map(h => pad(h.hour)), datasets: [{ label: 'Índice de actividad', data: d.hours.map(h => Math.round(h.score)), backgroundColor: d.hours.map(h => lv[level(h.score) - 1]), borderRadius: 4, borderSkipped: 'bottom', maxBarThickness: 22 }] },
      options: {
        maintainAspectRatio: false, animation: { duration: 300 },
        plugins: { legend: { display: false }, tooltip: { callbacks: { title: i => `${i[0].label}:00`, label: i => ` ${i.raw} · ${levelText(i.raw as number)}`, afterLabel: i => { const h = d.hours[i.dataIndex]; return `${weather(h.code).text} · viento ${Math.round(h.wind ?? 0)} km/h`; } } } },
        scales: { y: { min: 0, max: 100, ticks: { color: text2, stepSize: 25 }, grid: { color: border } }, x: { ticks: { color: text2, maxRotation: 0, autoSkip: true }, grid: { display: false } } }
      }
    };
  });

  protected tideChart = computed<ChartConfiguration | null>(() => {
    this.ui.theme();
    const d = this.day();
    if (!d || !d.hours.some(h => h.seaLevel != null)) return null;
    const text2 = cssVar('--text-2'), border = cssVar('--border');
    return {
      type: 'line',
      data: { labels: d.hours.map(h => pad(h.hour)), datasets: [{ label: 'Nivel del mar (m)', data: d.hours.map(h => h.seaLevel ?? null), borderColor: cssVar('--s1'), backgroundColor: 'transparent', borderWidth: 2, pointRadius: 0, pointHoverRadius: 5, tension: 0.35 }] },
      options: {
        maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
        plugins: { legend: { display: false }, tooltip: { callbacks: { title: i => `${i[0].label}:00`, label: i => ` ${round(i.raw as number, 2)} m` } } },
        scales: { y: { ticks: { color: text2 }, grid: { color: border } }, x: { ticks: { color: text2, maxRotation: 0 }, grid: { display: false } } }
      }
    };
  });

  /* Calendario */
  protected calMonth = signal((() => { const d = new Date(); d.setDate(1); return d; })());
  protected calTitle = computed(() => `${MONTHS_LONG[this.calMonth().getMonth()]} ${this.calMonth().getFullYear()}`);
  protected calendar = computed(() => {
    const y = this.calMonth().getFullYear(), m = this.calMonth().getMonth(), loc = this.store.activeLoc();
    const caught: Record<string, number> = {};
    for (const s of this.store.data().sessions) caught[s.date] = (caught[s.date] || 0) + s.catches.reduce((a, c) => a + (+c.count || 1), 0);
    const cells: ({ date: string; n: number; moon: string; score: number; caught: number | null } | null)[] = [];
    for (let i = 0; i < (new Date(y, m, 1).getDay() + 6) % 7; i++) cells.push(null);
    for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) {
      const iso = `${y}-${pad(m + 1)}-${pad(d)}`;
      const cd = calendarDay(iso, loc.lat, loc.lng, this.target());
      cells.push({ date: iso, n: d, moon: cd.sol.moon.emoji, score: cd.score, caught: iso in caught ? caught[iso] : null });
    }
    return cells;
  });
  protected calDetail = signal<ReturnType<typeof calendarDay> | null>(null);
  protected calDetailTitle = computed(() => (this.calDetail() ? fmtDate(this.calDetail()!.date, { weekday: 'long', day: 'numeric', month: 'long' }) : ''));

  moveMonth(n: number) { const d = new Date(this.calMonth()); d.setMonth(d.getMonth() + n); this.calMonth.set(d); }
  openCalDay(iso: string) {
    const idx = this.fc()?.days.findIndex(x => x.date === iso) ?? -1;
    if (idx >= 0) { this.dayIdx.set(idx); this.tab.set('dias'); return; }
    const loc = this.store.activeLoc();
    this.calDetail.set(calendarDay(iso, loc.lat, loc.lng, this.target()));
  }
  setTarget(id: string) { this.store.setSetting('targetSpecies', id); }
}
