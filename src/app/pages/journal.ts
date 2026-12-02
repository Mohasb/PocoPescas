/* Diario: listado de sesiones con filtros */
import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StoreService, totalCatches } from '../core/store.service';
import { SessionCard } from '../shared/session-card';
import { Icon } from '../shared/ui';

interface Filter { q: string; sp: string; mod: string; year: string; only: boolean; }

@Component({
  selector: 'app-journal',
  imports: [RouterLink, SessionCard, Icon],
  template: `
    <div class="page-head">
      <div><h1>Diario de pesca</h1><p>{{ results().length }} sesiones · {{ caught() }} capturas</p></div>
      <a class="btn btn-accent" routerLink="/nueva"><app-icon name="plus" /> Nueva sesión</a>
    </div>
    <div class="filters">
      <input type="search" placeholder="Buscar spot, notas, señuelo…" [value]="f().q" (input)="set('q', $any($event.target).value)">
      <select (change)="set('sp', $any($event.target).value)"><option value="">Todas las especies</option>@for (s of species(); track s) { <option [selected]="s === f().sp">{{ s }}</option> }</select>
      <select (change)="set('mod', $any($event.target).value)"><option value="">Todas las modalidades</option>@for (s of mods(); track s) { <option [selected]="s === f().mod">{{ s }}</option> }</select>
      <select (change)="set('year', $any($event.target).value)"><option value="">Todos los años</option>@for (y of years(); track y) { <option [selected]="y === f().year">{{ y }}</option> }</select>
      <label class="check"><input type="checkbox" [checked]="f().only" (change)="set('only', $any($event.target).checked)"> Solo con capturas</label>
    </div>
    @if (results().length) {
      <div class="cards">@for (s of results(); track s.id) { <app-session-card [session]="s" /> }</div>
    } @else if (store.sessions().length) {
      <div class="card empty"><div class="big">🔍</div><p>Ninguna sesión coincide con los filtros.</p></div>
    } @else {
      <div class="card empty"><div class="big">📓</div><p>Tu diario está vacío. ¡Registra tu primera jornada!</p><a class="btn btn-accent" routerLink="/nueva"><app-icon name="plus" /> Nueva sesión</a></div>
    }
    <a class="fab" routerLink="/nueva" title="Nueva sesión"><app-icon name="plus" [size]="28" /></a>`
})
export class JournalPage {
  protected store = inject(StoreService);
  protected f = signal<Filter>({ q: '', sp: '', mod: '', year: '', only: false, ...JSON.parse(sessionStorage.getItem('pp:jfilter') || '{}') });
  protected years = computed(() => [...new Set(this.store.sessions().map(s => s.date.slice(0, 4)))].sort().reverse());
  protected species = computed(() => [...new Set(this.store.sessions().flatMap(s => s.catches.map(c => c.species)))].sort());
  protected mods = computed(() => [...new Set(this.store.sessions().map(s => s.modality).filter(Boolean))].sort());
  protected results = computed(() => {
    const { q, sp, mod, year, only } = this.f();
    const ql = q.trim().toLowerCase();
    return this.store.sessions().filter(s => {
      if (sp && !s.catches.some(c => c.species === sp)) return false;
      if (mod && s.modality !== mod) return false;
      if (year && !s.date.startsWith(year)) return false;
      if (only && !totalCatches(s)) return false;
      if (ql) {
        const hay = [s.spotName, s.notes, s.modality, ...Object.values(s.gear || {}), ...s.catches.flatMap(c => [c.species, c.lure])].join(' ').toLowerCase();
        if (!hay.includes(ql)) return false;
      }
      return true;
    });
  });
  protected caught = computed(() => this.results().reduce((a, s) => a + totalCatches(s), 0));

  constructor() { effect(() => sessionStorage.setItem('pp:jfilter', JSON.stringify(this.f()))); }
  set<K extends keyof Filter>(k: K, v: Filter[K]) { this.f.update(x => ({ ...x, [k]: v })); }
}
