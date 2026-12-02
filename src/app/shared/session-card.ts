import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Session } from '../core/models';
import { moon } from '../core/solunar';
import { totalCatches } from '../core/store.service';
import { fmtDate, parseDate, stars } from '../core/utils';
import { PhotoDirective, SpeciesArt } from './ui';

@Component({
  selector: 'app-session-card',
  imports: [RouterLink, PhotoDirective, SpeciesArt],
  template: `
    @let s = session();
    <a class="card session-card" [routerLink]="link() || ['/sesion', s.id]">
      <div class="thumb">
        @if (photo(); as p) { <img [appPhoto]="p" alt=""> }
        @else { <app-species-art class="art" [name]="mainSpecies()" /> }
        <span class="badge tag" [class.accent]="total() > 0">{{ total() ? total() + (total() > 1 ? ' capturas' : ' captura') : 'Bolo' }}</span>
        <span class="moon" [title]="moonInfo().name">{{ moonInfo().emoji }}</span>
      </div>
      <div class="body">
        @if (owner(); as o) { <div class="owner"><span class="avatar sm">{{ o.avatar }}</span><b>{{ o.name }}</b></div> }
        <div class="row between"><b>{{ date() }}</b><span class="stars small">{{ rating() }}</span></div>
        <div class="meta"><span>📍 {{ s.spotName || 'Sin spot' }}</span><span>🎣 {{ s.modality || '—' }}</span><span>🕒 {{ s.start }}{{ s.end ? '–' + s.end : '' }}</span></div>
        @if (species().length) {
          <div class="chips">@for (x of species(); track x) { <span class="tag">{{ x }}</span> }</div>
        }
      </div>
    </a>`
})
export class SessionCard {
  readonly session = input.required<Session>();
  /** Enlace alternativo (p. ej. sesión de otro usuario en la comunidad) */
  readonly link = input<string[] | null>(null);
  /** Autor, para mostrar en el muro de la comunidad */
  readonly owner = input<{ name: string; avatar: string } | null>(null);
  protected total = computed(() => totalCatches(this.session()));
  protected photo = computed(() => this.session().catches.find(c => c.photo)?.photo || this.session().photos[0] || null);
  protected mainSpecies = computed(() => this.session().catches[0]?.species || null);
  protected moonInfo = computed(() => moon(parseDate(this.session().date, this.session().start)));
  protected species = computed(() => [...new Set(this.session().catches.map(c => c.species))].slice(0, 4));
  protected date = computed(() => fmtDate(this.session().date));
  protected rating = computed(() => stars(this.session().rating));
}
