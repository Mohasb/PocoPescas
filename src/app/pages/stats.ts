/* Estadísticas y patrones */
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ChartConfiguration } from 'chart.js';
import { InsightsService } from '../core/insights.service';
import { Session } from '../core/models';
import { LIGHT_NAMES } from '../core/solunar';
import { StoreService, totalCatches } from '../core/store.service';
import { UiService } from '../core/ui.service';
import { MONTHS, cssVar, parseDate, round } from '../core/utils';
import { ChartView } from '../shared/chart';
import { HBar, HBars, Icon, TipCard } from '../shared/ui';

const MOON_NAMES: Record<string, string> = { nueva: '🌑 Nueva', creciente: '🌓 Creciente', llena: '🌕 Llena', menguante: '🌗 Menguante' };
const TREND_NAMES: Record<string, string> = { bajando: '📉 Bajando', estable: '➖ Estable', subiendo: '📈 Subiendo' };

@Component({
  selector: 'app-stats',
  imports: [RouterLink, ChartView, HBars, Icon, TipCard],
  template: `
    <div class="page-head">
      <div><h1>Estadísticas</h1><p>Lo que dicen tus sesiones de ti como pescador.</p></div>
      <div class="chips">
        <button class="chip" [class.active]="year() === ''" (click)="year.set('')">Todo</button>
        @for (y of years(); track y) { <button class="chip" [class.active]="year() === y" (click)="year.set(y)">{{ y }}</button> }
      </div>
    </div>
    @if (ss().length) {
      @let k = kpis();
      <div class="kpis">
        <div class="kpi"><div class="label">Sesiones</div><div class="value">{{ ss().length }}</div><div class="sub">{{ k.hours }} h pescando</div></div>
        <div class="kpi"><div class="label">Capturas</div><div class="value">{{ k.total }}</div><div class="sub">{{ k.perSession }} por sesión</div></div>
        <div class="kpi"><div class="label">Éxito</div><div class="value">{{ k.success }}%</div><div class="sub">sesiones con captura</div></div>
        <div class="kpi"><div class="label">Especies</div><div class="value">{{ bySpecies().length }}</div><div class="sub">diferentes</div></div>
        <div class="kpi"><div class="label">Soltadas</div><div class="value">{{ k.releasedPct }}%</div><div class="sub">💙 {{ k.released }} peces</div></div>
        <div class="kpi"><div class="label">Mayor captura</div><div class="value" style="font-size:1.3rem">{{ k.biggest?.species || '—' }}</div><div class="sub">{{ k.biggestTxt }}</div></div>
      </div>
      <div class="layout-2 mt">
        <div>
          <div class="card">
            <div class="card-title"><h3>Capturas por mes</h3><span class="muted small">{{ year() || 'todos los años' }}</span></div>
            <app-chart [config]="monthChart()" label="Capturas por mes" />
          </div>
          <div class="card">
            <div class="card-title"><h3>Capturas por sesión según condiciones</h3></div>
            <div class="grid-2" style="gap:24px">
              <div><h4>Franja horaria</h4><app-hbars [rows]="byLight()" color="var(--s1)" /></div>
              <div><h4>Fase lunar</h4><app-hbars [rows]="byMoon()" color="var(--s7)" /></div>
              <div><h4>Presión</h4><app-hbars [rows]="byTrend()" color="var(--s3)" /></div>
              <div><h4>Modalidad</h4><app-hbars [rows]="byMod()" color="var(--s2)" /></div>
            </div>
          </div>
          <div class="card">
            <div class="card-title"><h3>🏆 Récords por especie</h3></div>
            <div class="table-wrap"><table class="tbl"><thead><tr><th>Especie</th><th>Capturas</th><th>Mayor talla</th><th>Mayor peso</th></tr></thead><tbody>
              @for (r of records(); track r.name) {
                <tr><td><b>{{ r.name }}</b></td><td>{{ r.n }}</td>
                  <td>@if (r.lenS) { <a [routerLink]="['/sesion', r.lenS]">{{ r.len }} cm</a> } @else { — }</td>
                  <td>@if (r.wS) { <a [routerLink]="['/sesion', r.wS]">{{ r.w }} kg</a> } @else { — }</td></tr>
              }
            </tbody></table></div>
          </div>
        </div>
        <div>
          <div class="card">
            <div class="card-title"><h3>🧠 Tus patrones</h3></div>
            @if (tips().length) {
              <p class="small muted">Comparado con tu media de {{ mean() }} capturas/sesión ({{ insights.analysis().n }} sesiones). Estos patrones ajustan tu índice de previsión.</p>
              <div class="insights">@for (t of tips(); track t.key + t.value) { <app-tip [tip]="t" /> }</div>
            } @else { <p class="muted">Necesitamos más sesiones (al menos 3, mejor con meteo automática) para detectar patrones fiables.</p> }
          </div>
          <div class="card"><div class="card-title"><h3>Especies</h3></div><app-hbars [rows]="bySpecies().slice(0, 10)" color="var(--s2)" /></div>
          <div class="card"><div class="card-title"><h3>Señuelos y cebos más efectivos</h3></div><app-hbars [rows]="byLure()" color="var(--s3)" /></div>
          <div class="card"><div class="card-title"><h3>Mejores spots</h3><span class="muted small">capturas/sesión</span></div><app-hbars [rows]="bySpot()" color="var(--s1)" /></div>
        </div>
      </div>
    } @else {
      <div class="card empty"><div class="big">📊</div><p>Aún no hay sesiones para analizar.</p><a class="btn btn-accent" routerLink="/nueva"><app-icon name="plus" /> Registrar sesión</a></div>
    }`
})
export class StatsPage {
  private store = inject(StoreService);
  protected insights = inject(InsightsService);
  private ui = inject(UiService);
  protected year = signal('');
  protected years = computed(() => [...new Set(this.store.sessions().map(s => s.date.slice(0, 4)))].sort().reverse());
  protected ss = computed(() => this.store.sessions().filter(s => !this.year() || s.date.startsWith(this.year())));
  private catches = computed(() => this.ss().flatMap(s => s.catches.map(c => ({ ...c, sid: s.id }))));

  protected kpis = computed(() => {
    const ss = this.ss(), cs = this.catches();
    const total = cs.reduce((a, c) => a + (+c.count || 1), 0);
    const released = cs.filter(c => c.released).reduce((a, c) => a + (+c.count || 1), 0);
    const hours = ss.reduce((a, s) => { if (!s.start || !s.end) return a; let d = (+parseDate(s.date, s.end) - +parseDate(s.date, s.start)) / 3_600_000; if (d < 0) d += 24; return a + d; }, 0);
    const biggest = cs.filter(c => c.weight || c.length).sort((a, b) => (b.weight || 0) - (a.weight || 0) || (b.length || 0) - (a.length || 0))[0];
    return {
      total, released, hours: Math.round(hours), perSession: round(total / ss.length, 1),
      success: Math.round((ss.filter(s => totalCatches(s) > 0).length / ss.length) * 100),
      releasedPct: total ? Math.round((released / total) * 100) : 0, biggest,
      biggestTxt: biggest ? [biggest.length ? biggest.length + ' cm' : '', biggest.weight ? biggest.weight + ' kg' : ''].filter(Boolean).join(' · ') : ''
    };
  });

  private count(key: (c: ReturnType<StatsPage['catches']>[number]) => string): HBar[] {
    const m: Record<string, number> = {};
    for (const c of this.catches()) { const k = key(c); if (k) m[k] = (m[k] || 0) + (+c.count || 1); }
    return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }));
  }
  private perSession(key: (s: Session) => string | null | undefined, order?: string[]): HBar[] {
    const m: Record<string, { n: number; c: number }> = {};
    for (const s of this.ss()) { const k = key(s); if (!k) continue; (m[k] ||= { n: 0, c: 0 }).n++; m[k].c += totalCatches(s); }
    const rows = Object.entries(m).map(([label, v]) => ({ label, value: round(v.c / v.n, 2)!, sub: `${v.n} ses.` }));
    return order ? order.map(o => rows.find(r => r.label === o)).filter((r): r is HBar & { sub: string } => !!r) : rows.sort((a, b) => b.value - a.value);
  }
  private feat = (s: Session) => this.insights.analysis().features.get(s.id);

  protected bySpecies = computed(() => this.count(c => c.species));
  protected byLure = computed(() => this.count(c => c.lure).slice(0, 8));
  protected byLight = computed(() => this.perSession(s => { const f = this.feat(s); return f ? LIGHT_NAMES[f.light] : null; }, Object.values(LIGHT_NAMES)));
  protected byMoon = computed(() => this.perSession(s => MOON_NAMES[this.feat(s)?.moon ?? ''], Object.values(MOON_NAMES)));
  protected byTrend = computed(() => this.perSession(s => TREND_NAMES[this.feat(s)?.trend ?? ''], Object.values(TREND_NAMES)));
  protected byMod = computed(() => this.perSession(s => s.modality));
  protected bySpot = computed(() => this.perSession(s => s.spotName).slice(0, 6));
  protected tips = computed(() => this.insights.tips(8));
  protected mean = computed(() => round(this.insights.analysis().mean, 1));

  protected records = computed(() => {
    const r: Record<string, { name: string; n: number; len: number | null; w: number | null; lenS: string | null; wS: string | null }> = {};
    for (const c of this.catches()) {
      const x = (r[c.species] ||= { name: c.species, n: 0, len: null, w: null, lenS: null, wS: null });
      x.n += +c.count || 1;
      if (c.length && (!x.len || c.length > x.len)) { x.len = c.length; x.lenS = c.sid; }
      if (c.weight && (!x.w || c.weight > x.w)) { x.w = c.weight; x.wS = c.sid; }
    }
    return Object.values(r).sort((a, b) => b.n - a.n);
  });

  protected monthChart = computed<ChartConfiguration>(() => {
    this.ui.theme();
    const months = Array(12).fill(0), sessM = Array(12).fill(0);
    for (const s of this.ss()) { const m = +s.date.slice(5, 7) - 1; months[m] += totalCatches(s); sessM[m]++; }
    const text2 = cssVar('--text-2');
    return {
      type: 'bar',
      data: { labels: MONTHS, datasets: [{ label: 'Capturas', data: months, backgroundColor: cssVar('--s1'), borderRadius: 4, borderSkipped: 'bottom', maxBarThickness: 28 }] },
      options: {
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: i => ` ${i.raw} capturas · ${sessM[i.dataIndex]} sesiones` } } },
        scales: { y: { beginAtZero: true, ticks: { color: text2, precision: 0 }, grid: { color: cssVar('--border') } }, x: { ticks: { color: text2 }, grid: { display: false } } }
      }
    };
  });
}
