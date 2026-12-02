/* Inicio: índice de ahora, mejor momento, 7 días, meteo, solunar, patrones y ranking */
import { Component, computed, inject, resource } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ARTICLES } from '../data/articles';
import { SPECIES } from '../data/species';
import { AuthService } from '../core/auth.service';
import { CommunityService } from '../core/community.service';
import { CompetitionService } from '../core/competition.service';
import { buildForecast, calendarDay, fmtWindow, profile } from '../core/forecast';
import { InsightsService } from '../core/insights.service';
import { solDay } from '../core/solunar';
import { StoreService } from '../core/store.service';
import { dayName, fmtDate, isoDate } from '../core/utils';
import { WeatherService } from '../core/weather.service';
import { SessionCard } from '../shared/session-card';
import { Gauge, Icon, TipCard } from '../shared/ui';
import { DayStrip, Periods, SunMoon, Timeline, WeatherMetrics } from '../shared/weather-ui';

@Component({
  selector: 'app-home',
  imports: [RouterLink, Gauge, Icon, TipCard, SessionCard, DayStrip, Periods, SunMoon, Timeline, WeatherMetrics],
  template: `
    <section class="hero" style="background-image:url(img/hero.svg)">
      <div class="hero-grid">
        <app-gauge [score]="nowScore()" [light]="true" [loading]="wx.isLoading()" />
        <div>
          <h1>{{ hello }}, {{ firstName() }} {{ auth.user()?.avatar }}</h1>
          <div style="opacity:.85;font-weight:600">{{ today }} · {{ loc().name }}@if (targetName()) { · 🎯 {{ targetName() }} }</div>
          <div>
            @if (wx.isLoading()) { <span class="best"><span class="spinner"></span> Calculando el mejor momento…</span> }
            @else if (fc(); as f) {
              @if (f.best) { <span class="best">⭐ Mejor momento: {{ bestLabel() }} · {{ round(f.best.score) }} pts</span> }
            } @else { <span class="best">📡 Sin conexión: índice solo solunar · mejor {{ fallbackWindow() }}</span> }
          </div>
          <div class="hero-stats">
            @if (auth.user()) {
            <div><small>Sesiones</small>{{ store.data().sessions.length }}</div>
            <div><small>Capturas</small>{{ store.totalCatchCount() }}</div>
            <div><small>Especies</small>{{ speciesCount() }}</div>
            <div><small>Luna</small>{{ sol().moon.emoji }} {{ sol().moon.illum }}%</div>
            @if (myRank(); as r) { <div><small>Ranking mes</small>🏆 {{ r }}</div> }
            } @else {
              <div><small>Luna</small>{{ sol().moon.emoji }} {{ sol().moon.illum }}%</div>
              <a class="btn btn-accent btn-sm" routerLink="/login">Crea tu cuenta gratis y guarda tus capturas</a>
            }
          </div>
        </div>
      </div>
    </section>

    <div class="layout-2 mt">
      <div>
        <div class="card">
          <div class="card-title"><h2>Próximos 7 días</h2><a routerLink="/prevision">Previsión completa →</a></div>
          @if (fc(); as f) { <app-day-strip [days]="f.days" (select)="openDay($event)" /> }
          @else if (wx.isLoading()) { <div class="loading-box"><span class="spinner"></span> Consultando la previsión…</div> }
          @else { <p class="muted">No se pudo cargar la previsión meteorológica. Revisa tu conexión.</p> }
        </div>
        <div class="card">
          <div class="card-title"><h2>Ahora mismo</h2><span class="muted small">{{ fc()?.now?.personal?.active ? 'Índice personalizado con ' + fc()!.now!.personal.n + ' sesiones' : 'Datos: Open-Meteo' }}</span></div>
          @if (wx.hasValue()) { <app-weather-metrics [w]="wx.value().current" /> }
          @else if (wx.isLoading()) { <div class="loading-box"><span class="spinner"></span> Cargando…</div> }
          @else { <p class="muted">Sin datos meteorológicos.</p> }
        </div>
        <div class="card">
          <div class="card-title"><h2>Últimas sesiones</h2><a routerLink="/diario">Ver diario →</a></div>
          @if (store.sessions().length) {
            <div class="cards">@for (s of last(); track s.id) { <app-session-card [session]="s" /> }</div>
          } @else {
            <div class="empty"><div class="big">🎣</div><p>Aún no has registrado ninguna sesión.</p><a class="btn btn-accent" routerLink="/nueva"><app-icon name="plus" /> Registrar la primera</a></div>
          }
        </div>
      </div>
      <div>
        <div class="card">
          <div class="card-title"><h3>Sol, luna y periodos solunares</h3></div>
          <app-timeline [sol]="sol()" />
          <div class="mt"><app-sun-moon [sol]="sol()" /></div>
          <div class="mt"><app-periods [sol]="sol()" /></div>
        </div>
        <div class="card">
          <div class="card-title"><h3>🏆 Competición del mes</h3><a routerLink="/competicion" class="small">Ranking</a></div>
          @for (r of top3(); track r.p.username; let i = $index) {
            <div class="row between" style="padding:4px 0"><span>{{ ['🥇','🥈','🥉'][i] }} {{ r.p.avatar }} <b>{{ r.p.name }}</b></span><span class="muted">{{ r.display }}</span></div>
          } @empty { <p class="muted">@if (auth.user()) { Nadie ha pescado este mes todavía. ¡Sé el primero! } @else { <a routerLink="/competicion">Únete</a> y compite con tus amigos a ver quién pesca más. }</p> }
        </div>
        <div class="card">
          <div class="card-title"><h3>👥 Actividad de la comunidad</h3><a routerLink="/comunidad" class="small">Ver todo</a></div>
          @for (f of recent(); track f.user.username + f.session.id) {
            <a class="row between feed-row" [routerLink]="['/comunidad', f.user.username, f.session.id]">
              <span><span class="avatar sm" style="display:inline-grid">{{ f.user.avatar }}</span> <b>{{ f.user.name }}</b> · {{ f.summary }}</span><span class="muted small">{{ f.date }}</span>
            </a>
          } @empty { <p class="muted small" style="margin:0">@if (auth.user()) { Aún no hay capturas de otros pescadores. ¡Invita a tus amigos! } @else { <a routerLink="/comunidad">Entra o crea tu cuenta</a> para ver lo que pescan los demás. }</p> }
        </div>
        <div class="card">
          <div class="card-title"><h3>🧠 Tus patrones</h3><a routerLink="/estadisticas" class="small">Ver más</a></div>
          @if (tips().length) { <div class="insights">@for (t of tips(); track t.key + t.value) { <app-tip [tip]="t" /> }</div> }
          @else { <p class="muted">Registra al menos 3 sesiones y POCOPESCAS empezará a descubrir en qué condiciones pescas mejor.</p> }
        </div>
        <div class="card">
          <div class="card-title"><h3>🐟 En temporada este mes</h3><a routerLink="/especies" class="small">Guía</a></div>
          <div class="chips">@for (s of season; track s.id) { <a class="chip" [routerLink]="['/especies', s.id]">{{ s.name }}</a> }</div>
        </div>
        <a class="card article-card" [routerLink]="['/articulo', featured.id]">
          <img [src]="featured.cover" alt="">
          <div class="body"><span class="tag accent">Artículo destacado</span><h3 class="mt">{{ featured.title }}</h3><p class="muted small">{{ featured.subtitle }}</p></div>
        </a>
      </div>
    </div>`
})
export class HomePage {
  protected auth = inject(AuthService);
  protected store = inject(StoreService);
  private insights = inject(InsightsService);
  private comp = inject(CompetitionService);
  private community = inject(CommunityService);
  private weather = inject(WeatherService);
  private router = inject(Router);

  protected round = Math.round;
  protected hello = (h => (h < 6 ? 'Buenas noches' : h < 13 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches'))(new Date().getHours());
  protected today = fmtDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' });
  protected featured = ARTICLES.find(a => a.featured) || ARTICLES[0];
  protected season = SPECIES.filter(s => s.months[new Date().getMonth()] >= 0.8).slice(0, 6);

  protected loc = this.store.activeLoc;
  protected target = computed(() => this.store.settings().targetSpecies);
  protected targetName = computed(() => (this.target() ? profile(this.target()).name : ''));
  protected firstName = computed(() => (this.auth.user()?.name || 'pescador').split(' ')[0]);

  protected wx = resource({ params: () => this.loc(), loader: ({ params }) => this.weather.forecast(params) });
  protected fc = computed(() => (this.wx.hasValue() ? buildForecast(this.wx.value(), this.target(), f => this.insights.personalFactor(f)) : null));
  protected sol = computed(() => solDay(isoDate(), this.loc().lat, this.loc().lng));
  private fallback = computed(() => calendarDay(isoDate(), this.loc().lat, this.loc().lng, this.target()));
  protected fallbackWindow = computed(() => fmtWindow(this.fallback().best));
  protected nowScore = computed(() => this.fc()?.now?.score ?? (this.wx.isLoading() ? 0 : this.fallback().score));
  protected bestLabel = computed(() => {
    const b = this.fc()?.best;
    return b ? `${b.date === isoDate() ? 'hoy' : dayName(b.date, false)} ${fmtWindow(b)}` : '';
  });

  protected speciesCount = computed(() => new Set(this.store.data().sessions.flatMap(s => s.catches.map(c => c.species))).size);
  protected last = computed(() => this.store.sessions().slice(0, 3));
  protected tips = computed(() => this.insights.tips(3));
  private month = computed(() => this.comp.ranking('mes', 'puntos'));
  protected top3 = computed(() => this.month().filter(r => r.catches > 0).slice(0, 3));
  protected myRank = computed(() => {
    const rows = this.month(), i = rows.findIndex(r => r.p.source === 'tú');
    return i >= 0 && rows.length > 1 ? `${i + 1}º de ${rows.length}` : '';
  });

  protected recent = computed(() => this.community.feed().filter(f => !f.mine && f.session.catches.length).slice(0, 4).map(f => ({
    ...f, date: fmtDate(f.session.date, { day: 'numeric', month: 'short' }),
    summary: f.session.catches.slice(0, 2).map(c => c.species + (c.length ? ' ' + c.length + ' cm' : '')).join(', ') + (f.session.catches.length > 2 ? '…' : '')
  })));

  openDay(i: number) { this.router.navigate(['/prevision'], { queryParams: { dia: i } }); }
}
