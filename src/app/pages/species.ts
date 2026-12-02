/* Guía de especies */
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { SPECIES } from '../data/species';
import { findSpecies } from '../core/art';
import { Species } from '../core/models';
import { StoreService } from '../core/store.service';
import { Modal, SeasonBar, SpeciesArt } from '../shared/ui';

const HOURS: Record<string, string> = { alba: '🌅 Alba', dia: '☀️ Día', ocaso: '🌇 Ocaso', noche: '🌙 Noche' };

@Component({
  selector: 'app-species',
  imports: [Modal, SeasonBar, SpeciesArt, RouterLink],
  template: `
    <div class="page-head">
      <div><h1>Guía de especies</h1><p>Temporadas, técnicas y trucos para las especies del Mediterráneo.</p></div>
      <input type="search" placeholder="Buscar especie…" style="max-width:260px" (input)="q.set($any($event.target).value)">
    </div>
    <div class="chips" style="margin-bottom:16px">
      <button class="chip" [class.active]="group() === ''" (click)="group.set('')">Todas</button>
      <button class="chip" [class.active]="group() === '__season'" (click)="group.set('__season')">🔥 En temporada</button>
      @for (g of groups; track g) { <button class="chip" [class.active]="group() === g" (click)="group.set(g)">{{ g }}</button> }
    </div>
    <div class="cards">
      @for (s of list(); track s.id) {
        <button class="card species-card" (click)="openId.set(s.id)">
          <div class="sp-art"><app-species-art [species]="s" /></div>
          <div class="body">
            <div class="row between"><h3 style="margin:0">{{ s.name }}</h3>@if (s.months[month] >= 0.8) { <span class="tag accent">Temporada</span> }</div>
            <div class="sci">{{ s.sci }}</div>
            <app-season-bar [species]="s" [legend]="false" />
          </div>
        </button>
      } @empty { <p class="muted">Sin resultados.</p> }
    </div>

    @if (open(); as s) {
      <app-modal [title]="s.name" [wide]="true" (closed)="openId.set(null)">
        <div class="sci muted" style="margin-top:-8px"><em>{{ s.sci }}</em> · {{ s.group }}</div>
        <div style="background:linear-gradient(180deg,var(--primary-soft),var(--surface-2));border-radius:16px;padding:16px 40px;margin-top:10px"><app-species-art [species]="s" /></div>
        <p class="mt">{{ s.desc }}</p>
        <h4>Temporada</h4><app-season-bar [species]="s" />
        <div class="metrics mt">
          <div class="metric"><div class="m-label">Mejor hora</div><div class="m-val" style="font-size:1rem">{{ bestHours(s) }}</div></div>
          <div class="metric"><div class="m-label">Luna</div><div class="m-val" style="font-size:1rem">{{ moonTxt[s.moon] }}</div></div>
          <div class="metric"><div class="m-label">Mar</div><div class="m-val" style="font-size:1rem">{{ wavesTxt[s.waves] }}</div></div>
          <div class="metric"><div class="m-label">Agua ideal</div><div class="m-val">{{ s.water[0] }}–{{ s.water[1] }}º</div></div>
          <div class="metric"><div class="m-label">Talla mín.</div><div class="m-val">{{ s.minSize ? s.minSize + ' cm' : '—' }}</div><div class="m-sub">{{ s.minSize ? 'Orientativa (UE)' : s.minSizeNote }}</div></div>
        </div>
        <h4 class="mt">Técnicas</h4><div class="chips">@for (t of s.techniques; track t) { <span class="tag">{{ t }}</span> }</div>
        <h4 class="mt">Señuelos y cebos</h4><div class="chips">@for (t of s.baits; track t) { <span class="tag accent">{{ t }}</span> }</div>
        <div class="callout">💡 {{ s.tips }}</div>
        <div class="card" style="box-shadow:none;background:var(--surface-2)">
          <b>Tus capturas:</b>
          @if (mine(); as m) { {{ m.n }} @if (m.rec) { · récord <a [routerLink]="['/sesion', m.rec.sid]" (click)="openId.set(null)">{{ m.rec.length }} cm</a> } }
          @else { todavía ninguna. ¡A por ella! 🎯 }
        </div>
        <p class="small muted mt">La talla mínima es orientativa (Reglamento UE para el Mediterráneo). Consulta siempre la normativa vigente de tu comunidad autónoma.</p>
        <div class="modal-actions"><button class="btn btn-primary" (click)="forecastFor(s)">📈 Ver previsión para {{ s.name }}</button></div>
      </app-modal>
    }`
})
export class SpeciesPage {
  readonly id = input<string>();
  private store = inject(StoreService);
  private router = inject(Router);
  protected month = new Date().getMonth();
  protected groups = [...new Set(SPECIES.map(s => s.group))];
  protected moonTxt: Record<string, string> = { dark: '🌑 Noches oscuras', full: '🌕 Luna llena', any: 'Indiferente' };
  protected wavesTxt: Record<string, string> = { calm: 'Mar en calma', moved: 'Algo de mar', any: 'Indiferente' };
  protected q = signal('');
  protected group = signal('');
  protected openId = linkedSignal<string | null>(() => this.id() ?? null);
  protected open = computed(() => SPECIES.find(s => s.id === this.openId()) ?? null);
  protected list = computed(() => {
    const q = this.q().trim().toLowerCase(), g = this.group();
    return SPECIES.filter(s => (!q || (s.name + s.sci).toLowerCase().includes(q)) && (!g || (g === '__season' ? s.months[this.month] >= 0.8 : s.group === g)));
  });
  protected mine = computed(() => {
    const sp = this.open();
    if (!sp) return null;
    const cs = this.store.data().sessions.flatMap(x => x.catches.filter(c => findSpecies(c.species)?.id === sp.id).map(c => ({ ...c, sid: x.id })));
    if (!cs.length) return null;
    return { n: cs.reduce((a, c) => a + (+c.count || 1), 0), rec: cs.filter(c => c.length).sort((a, b) => b.length! - a.length!)[0] };
  });
  protected bestHours = (s: Species) => Object.entries(s.hours).sort((a, b) => b[1] - a[1]).filter(x => x[1] >= 0.8).map(x => HOURS[x[0]]).join(', ') || '—';

  forecastFor(s: Species) { this.store.setSetting('targetSpecies', s.id); this.router.navigateByUrl('/prevision'); }
}
