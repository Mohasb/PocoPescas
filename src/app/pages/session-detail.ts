/* Detalle de una sesión */
import { Component, ElementRef, OnDestroy, computed, effect, inject, input, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import * as L from 'leaflet';
import { findSpecies } from '../core/art';
import { features } from '../core/insights.service';
import { LIGHT_NAMES, solDay } from '../core/solunar';
import { AuthService } from '../core/auth.service';
import { CommunityService } from '../core/community.service';
import { StoreService, totalCatches } from '../core/store.service';
import { UiService } from '../core/ui.service';
import { fmtDate, hhmm, parseDate, stars } from '../core/utils';
import { Icon, PhotoDirective, SpeciesArt } from '../shared/ui';
import { Timeline, WeatherMetrics } from '../shared/weather-ui';
import { pinIcon } from './map';

@Component({
  selector: 'app-session-detail',
  imports: [RouterLink, Icon, PhotoDirective, SpeciesArt, Timeline, WeatherMetrics],
  template: `
    @if (s(); as s) {
      <div class="page-head">
        <div>@if (owner(); as o) { <a routerLink="/comunidad" class="small"><app-icon name="back" [size]="14" /> Comunidad</a> } @else { <a routerLink="/diario" class="small"><app-icon name="back" [size]="14" /> Diario</a> }
          @if (owner(); as o) { <div class="owner mt"><span class="avatar sm">{{ o.avatar }}</span><b>Sesión de {{ o.name }}</b></div> }
          <h1 style="text-transform:capitalize">{{ title() }}</h1>
          <p>📍 {{ s.spotName || 'Sin spot' }} · 🕒 {{ s.start || '—' }}{{ s.end ? '–' + s.end : '' }} · 🎣 {{ s.modality || '—' }} · <span class="stars">{{ rating() }}</span></p></div>
        <div class="row">
          <button class="btn btn-ghost" (click)="share()"><app-icon name="share" [size]="16" /> Compartir</button>
          @if (!owner()) {
            <a class="btn" [routerLink]="['/sesion', s.id, 'editar']"><app-icon name="edit" [size]="16" /> Editar</a>
            <button class="btn btn-danger" (click)="remove()" aria-label="Eliminar"><app-icon name="trash" [size]="16" /></button>
          }
        </div>
      </div>
      @if (photos().length) {
        <div class="card"><div class="gallery">@for (p of photos(); track p) { <img [appPhoto]="p" alt="Foto" (click)="zoom($event)"> }</div></div>
      }
      <div class="layout-2 mt">
        <div>
          <div class="card">
            <div class="card-title"><h2>Capturas</h2><span class="tag" [class.accent]="total()">{{ total() ? total() + ' en total' : 'Bolo' }}</span></div>
            @for (c of catches(); track c.id) {
              <div class="catch-row">
                <div class="c-img">@if (c.photo) { <img [appPhoto]="c.photo" alt="" (click)="zoom($event)"> } @else { <app-species-art [name]="c.species" /> }</div>
                <div style="flex:1">
                  <b>{{ c.species }}</b> @if (c.count > 1) { <span class="tag">×{{ c.count }}</span> }
                  @if (c.released) { <span class="tag ok">Suelta 💙</span> } @if (c.under) { <span class="tag accent">Bajo talla</span> }
                  <div class="muted small">{{ c.meta || 'Sin medidas' }}</div>
                </div>
              </div>
            } @empty { <p class="muted">No hubo capturas en esta sesión. ¡Otra vez será!</p> }
          </div>
          @if (s.notes) { <div class="card"><h3>Notas</h3><p style="white-space:pre-wrap;margin:0">{{ s.notes }}</p></div> }
          <div class="card"><div class="card-title"><h3>Condiciones</h3>@if (s.weather.auto) { <span class="muted small">Datos Open-Meteo</span> }</div>
            <app-weather-metrics [w]="s.weather" /></div>
          @if (s.lat != null) { <div class="card"><h3>Ubicación</h3><div class="mini-map" #mini></div></div> }
        </div>
        <div>
          <div class="card">
            <h3>Luna y solunar</h3>
            <div class="metrics">
              <div class="metric"><div class="m-label">Luna</div><div class="m-val">{{ sol().moon.emoji }} {{ sol().moon.illum }}%</div><div class="m-sub">{{ sol().moon.name }}</div></div>
              <div class="metric"><div class="m-label">Franja</div><div class="m-val">{{ light() }}</div></div>
            </div>
            <div class="mt"><app-timeline [sol]="sol()" /></div>
            <p class="small mt">{{ overlapText() }}</p>
          </div>
          <div class="card">
            <h3>Material</h3>
            <dl class="kv">
              @for (g of gear(); track g[0]) { <dt>{{ g[0] }}</dt><dd>{{ g[1] }}</dd> } @empty { <dd class="muted">Sin datos de material</dd> }
            </dl>
          </div>
        </div>
      </div>
    } @else {
      <div class="card empty"><div class="big">🤷</div><p>Sesión no encontrada.</p><a class="btn" routerLink="/diario">Volver al diario</a></div>
    }`
})
export class SessionDetailPage implements OnDestroy {
  readonly id = input.required<string>();
  /** Usuario dueño de la sesión (ruta /comunidad/:user/:id) */
  readonly user = input<string>();
  private auth = inject(AuthService);
  private community = inject(CommunityService);
  private store = inject(StoreService);
  private ui = inject(UiService);
  private router = inject(Router);
  private mini = viewChild<ElementRef<HTMLDivElement>>('mini');
  private map: L.Map | null = null;

  /** Si la sesión es de otro pescador, sus datos (solo lectura) */
  protected owner = computed(() => {
    const u = this.user();
    return u && u !== this.auth.user()?.username ? this.community.user(u) : null;
  });
  protected s = computed(() => (this.user() && this.owner() !== null ? this.community.session(this.user()!, this.id()) : this.store.session(this.id())) ?? undefined);
  protected title = computed(() => fmtDate(this.s()!.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
  protected rating = computed(() => stars(this.s()!.rating));
  protected total = computed(() => totalCatches(this.s()!));
  protected photos = computed(() => { const s = this.s()!; return [...s.photos, ...s.catches.map(c => c.photo).filter((x): x is string => !!x)]; });
  protected catches = computed(() => this.s()!.catches.map(c => {
    const sp = findSpecies(c.species);
    return { ...c, under: !!(sp?.minSize && c.length && c.length < sp.minSize), meta: [c.length ? c.length + ' cm' : '', c.weight ? c.weight + ' kg' : '', c.lure ? '🪝 ' + c.lure : ''].filter(Boolean).join(' · ') };
  }));
  protected sol = computed(() => { const s = this.s()!; return solDay(s.date, s.lat ?? this.store.activeLoc().lat, s.lng ?? this.store.activeLoc().lng); });
  protected light = computed(() => LIGHT_NAMES[features(this.s()!).light]);
  protected overlapText = computed(() => {
    const s = this.s()!, st = parseDate(s.date, s.start || '12:00'), en = s.end ? parseDate(s.date, s.end) : new Date(+st + 7_200_000);
    const ov = [...this.sol().majors, ...this.sol().minors].filter(p => p.start < en && p.end > st);
    return ov.length ? `✅ Tu sesión coincidió con ${ov.map(p => `un periodo ${p.type === 'major' ? 'mayor' : 'menor'} (${hhmm(p.start)}–${hhmm(p.end)})`).join(' y ')}.` : 'Tu sesión no coincidió con ningún periodo solunar.';
  });
  protected gear = computed(() => {
    const g = this.s()!.gear || {};
    return ([['Caña', g.rod], ['Carrete', g.reel], ['Línea', g.line], ['Bajo', g.leader], ['Señuelo', g.lure], ['Cebo', g.bait]] as [string, string | undefined][]).filter(x => x[1]);
  });

  constructor() {
    effect(() => {
      const el = this.mini()?.nativeElement, s = this.s();
      if (!el || !s || s.lat == null || s.lng == null || this.map) return;
      this.map = L.map(el, { zoomControl: false, attributionControl: false }).setView([s.lat, s.lng], 14);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(this.map);
      L.marker([s.lat, s.lng], { icon: pinIcon('catch', '🎣') }).addTo(this.map);
    });
  }

  zoom(e: Event) { const src = (e.target as HTMLImageElement).src; if (src) this.ui.lightboxSrc.set(src); }

  async remove() {
    if (!(await this.ui.confirm('¿Eliminar esta sesión y sus fotos? No se puede deshacer.', { ok: 'Eliminar', danger: true }))) return;
    await this.store.deleteSession(this.id());
    this.ui.toast('Sesión eliminada');
    this.router.navigateByUrl('/diario');
  }

  async share() {
    const s = this.s()!, w = s.weather, m = this.sol().moon;
    const txt = `🎣 POCOPESCAS · ${fmtDate(s.date)} en ${s.spotName || '—'} (${s.modality || ''})\n` +
      (s.catches.map(c => `• ${c.species}${c.count > 1 ? ' ×' + c.count : ''}${c.length ? ' ' + c.length + ' cm' : ''}${c.weight ? ' ' + c.weight + ' kg' : ''}${c.lure ? ' con ' + c.lure : ''}`).join('\n') || '• Bolo 😅') +
      `\n${m.emoji} ${m.name}${w.wind != null ? ` · 🌬️ ${w.wind} km/h` : ''}${w.waves != null ? ` · 🌊 ${w.waves} m` : ''}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Mi sesión de pesca', text: txt });
      else { await navigator.clipboard.writeText(txt); this.ui.toast('Resumen copiado al portapapeles 📋', 'ok'); }
    } catch { /* cancelado */ }
  }

  ngOnDestroy() { this.map?.remove(); }
}
