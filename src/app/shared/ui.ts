/* Componentes y utilidades de interfaz reutilizables (standalone + signals) */
import { Component, Directive, ElementRef, Pipe, PipeTransform, computed, effect, inject, input, output } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { artByName, genericArt, speciesArt } from '../core/art';
import { Species, Tip } from '../core/models';
import { PhotoService } from '../core/photo.service';
import { MONTHS, MONTHS_LONG, clamp, level, levelText, round } from '../core/utils';

const ICONS: Record<string, string> = {
  home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  trend: '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',
  map: '<polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/>',
  book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  bars: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
  fish: '<path d="M2 12c3.5-5 10-6.5 15-2.5L21 6v12l-4-3.5C12 18.5 5.5 17 2 12z"/><circle cx="7" cy="11" r="1"/>',
  news: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
  bag: '<rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  trophy: '<circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
  target: '<circle cx="12" cy="12" r="10"/><line x1="22" y1="12" x2="18" y2="12"/><line x1="6" y1="12" x2="2" y2="12"/><line x1="12" y1="6" x2="12" y2="2"/><line x1="12" y1="22" x2="12" y2="18"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
  more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  back: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
  sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>'
};

@Pipe({ name: 'safeHtml' })
export class SafeHtmlPipe implements PipeTransform {
  private s = inject(DomSanitizer);
  /** Solo para HTML/SVG generado por la propia app (contenido de confianza) */
  transform(v: string | null | undefined): SafeHtml { return this.s.bypassSecurityTrustHtml(v || ''); }
}

@Component({
  selector: 'app-icon',
  template: '<span class="ic-wrap" [innerHTML]="svg()"></span>',
  host: { 'aria-hidden': 'true', style: 'display:inline-flex' }
})
export class Icon {
  readonly name = input.required<string>();
  readonly size = input(20);
  private s = inject(DomSanitizer);
  protected svg = computed(() => this.s.bypassSecurityTrustHtml(
    `<svg class="ic" width="${this.size()}" height="${this.size()}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[this.name()] || ''}</svg>`));
}

@Component({
  selector: 'app-gauge',
  template: `
    <div class="gauge" [class.sm]="small()">
      <svg viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="42" fill="none" [attr.stroke]="light() ? 'rgba(255,255,255,.25)' : 'var(--surface-2)'" stroke-width="9" />
        <circle cx="50" cy="50" r="42" fill="none" [attr.stroke]="light() ? '#fff' : 'var(--primary-2)'" stroke-width="9" stroke-linecap="round" [attr.stroke-dasharray]="loading() ? '0 999' : dash()" />
      </svg>
      <div class="gauge-val"><div>@if (loading()) { <div class="num"><span class="spinner" style="width:30px;height:30px"></span></div><div class="lbl">Calculando</div> } @else { <div class="num">{{ rounded() }}</div><div class="lbl">{{ label() }}</div> }</div></div>
    </div>`
})
export class Gauge {
  readonly score = input(0);
  readonly light = input(false);
  readonly small = input(false);
  readonly loading = input(false);
  protected rounded = computed(() => Math.round(this.score()));
  protected label = computed(() => levelText(this.score()));
  protected dash = computed(() => { const c = 2 * Math.PI * 42; return `${c * clamp(this.score(), 0, 100) / 100} ${c}`; });
}

@Component({
  selector: 'app-score',
  template: `<span class="score-pill" [attr.data-l]="lvl()" [title]="text()">{{ rounded() }}</span>`
})
export class ScorePill {
  readonly score = input(0);
  protected lvl = computed(() => level(this.score()));
  protected text = computed(() => levelText(this.score()));
  protected rounded = computed(() => Math.round(this.score()));
}

@Component({
  selector: 'app-species-art',
  template: '<div class="art-svg" [innerHTML]="svg()"></div>',
  host: { style: 'display:block' }
})
export class SpeciesArt {
  readonly species = input<Species | null>(null);
  readonly name = input<string | null>(null);
  private s = inject(DomSanitizer);
  protected svg = computed(() => this.s.bypassSecurityTrustHtml(
    this.species() ? speciesArt(this.species()) : this.name() ? artByName(this.name()) : genericArt()));
}

/** <img [appPhoto]="id"> carga la foto desde IndexedDB */
@Directive({ selector: 'img[appPhoto]' })
export class PhotoDirective {
  readonly appPhoto = input<string | null>(null);
  private el = inject<ElementRef<HTMLImageElement>>(ElementRef);
  private photos = inject(PhotoService);
  constructor() {
    effect(() => {
      const id = this.appPhoto();
      if (!id) return;
      if (id.startsWith('data:')) { this.el.nativeElement.src = id; return; }
      this.photos.get(id).then(src => { if (src && this.appPhoto() === id) this.el.nativeElement.src = src; });
    });
  }
}

@Component({
  selector: 'app-tip',
  template: `
    <div class="insight" [class.pos]="tip().positive" [class.neg]="!tip().positive">
      <div class="i-ico">{{ tip().icon }}</div>
      <div class="i-txt">Capturas <b>un {{ abs() }}% {{ tip().positive ? 'más' : 'menos' }}</b> {{ tip().label }}
        <div class="muted small">{{ tip().n }} sesiones · {{ mean() }} capturas/sesión</div></div>
    </div>`
})
export class TipCard {
  readonly tip = input.required<Tip>();
  protected abs = computed(() => Math.abs(this.tip().pct));
  protected mean = computed(() => round(this.tip().mean, 1));
}

export interface HBar { label: string; value: number; sub?: string; }
@Component({
  selector: 'app-hbars',
  template: `
    @if (rows().length) {
      <div class="bars-h">
        @for (r of rows(); track r.label) {
          <div class="bar-h" [title]="r.label + ': ' + r.value">
            <span class="lbl">{{ r.label }}</span>
            <span class="track"><i [style.width.%]="r.value / max() * 100" [style.background]="color()"></i></span>
            <span class="val">{{ r.value }} @if (r.sub) { <span class="muted small">{{ r.sub }}</span> }</span>
          </div>
        }
      </div>
    } @else { <p class="muted">Sin datos todavía.</p> }`
})
export class HBars {
  readonly rows = input<HBar[]>([]);
  readonly color = input('var(--s1)');
  protected max = computed(() => Math.max(0.0001, ...this.rows().map(r => r.value)));
}

@Component({
  selector: 'app-season-bar',
  template: `
    <div class="season">
      @for (m of months(); track $index) {
        <div [class.now]="$index === current" [style.background]="m.bg" [style.color]="m.fg" [title]="m.title">{{ m.letter }}</div>
      }
    </div>
    @if (legend()) {
      <div class="season-legend"><span><i style="background:var(--act-1)"></i>Poco</span><span><i style="background:var(--act-3)"></i>Bien</span><span><i style="background:var(--act-5)"></i>Temporada alta</span></div>
    }`
})
export class SeasonBar {
  readonly species = input.required<Species>();
  readonly legend = input(true);
  protected current = new Date().getMonth();
  protected months = computed(() => this.species().months.map((v, i) => {
    const l = v >= 0.85 ? 5 : v >= 0.65 ? 4 : v >= 0.45 ? 3 : v >= 0.25 ? 2 : 1;
    return { bg: `var(--act-${l})`, fg: l >= 3 ? '#fff' : 'var(--text)', letter: MONTHS[i][0], title: `${MONTHS_LONG[i]}: ${Math.round(v * 100)}%` };
  }));
}

@Component({
  selector: 'app-modal',
  imports: [Icon],
  template: `
    <div class="modal-back" (click)="closed.emit()">
      <div class="modal" [class.wide]="wide()" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
        @if (title()) {
          <div class="modal-head"><h2>{{ title() }}</h2>
            <button class="btn btn-icon btn-ghost" (click)="closed.emit()" aria-label="Cerrar"><app-icon name="x" /></button></div>
        }
        <ng-content />
      </div>
    </div>`,
  host: { '(document:keydown.escape)': 'closed.emit()' }
})
export class Modal {
  readonly title = input('');
  readonly wide = input(false);
  readonly closed = output<void>();
}
