/* Perfil y ajustes */
import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { SPECIES } from '../data/species';
import { AuthService } from '../core/auth.service';
import { CompetitionService } from '../core/competition.service';
import { withDemoData } from '../core/seed';
import { StoreService } from '../core/store.service';
import { Theme, UiService } from '../core/ui.service';
import { download, fmtDate, isoDate } from '../core/utils';
import { Icon } from '../shared/ui';

@Component({
  selector: 'app-profile',
  imports: [Icon],
  template: `
    <div class="page-head"><div><h1>Perfil</h1></div></div>
    <div class="layout-2">
      <div>
        <div class="card">
          <div class="row" style="gap:16px">
            <div class="avatar" style="width:72px;height:72px;font-size:2.2rem">{{ auth.user()?.avatar }}</div>
            <div><h2 style="margin:0">{{ auth.user()?.name }}</h2><div class="muted">&#64;{{ auth.user()?.username }}{{ since() }}</div></div>
          </div>
          <div class="kpis mt">
            <div class="kpi"><div class="label">Sesiones</div><div class="value">{{ store.data().sessions.length }}</div></div>
            <div class="kpi"><div class="label">Capturas</div><div class="value">{{ store.totalCatchCount() }}</div></div>
            <div class="kpi"><div class="label">Spots</div><div class="value">{{ store.spots().length }}</div></div>
          </div>
        </div>
        <div class="card">
          <h3>Ajustes</h3>
          <div class="field"><label>Tema</label>
            <div class="chips">@for (t of themes; track t[0]) { <button class="chip" [class.active]="ui.theme() === t[0]" (click)="ui.setTheme(t[0])">{{ t[1] }}</button> }</div></div>
          <div class="field"><label>Especie objetivo por defecto</label>
            <select (change)="store.setSetting('targetSpecies', $any($event.target).value); ui.toast('Guardado', 'ok')">
              <option value="">🎯 General (todas)</option>
              @for (s of species; track s.id) { <option [value]="s.id" [selected]="s.id === store.settings().targetSpecies">{{ s.name }}</option> }
            </select></div>
          <div class="field"><label>Ubicación de la previsión</label>
            <div class="row"><b>📍 {{ store.activeLoc().name }}</b><button class="btn btn-ghost btn-sm" (click)="ui.locationPickerOpen.set(true)">Cambiar</button></div></div>
        </div>
        <div class="card">
          <h3>Tus datos</h3>
          <p class="small muted">Sin servidor, todo se guarda en <b>este navegador</b> (sesiones en localStorage y fotos en IndexedDB). Exporta una copia de seguridad de vez en cuando o para pasar tus datos a otro dispositivo.</p>
          <div class="row">
            <button class="btn btn-primary" (click)="exportAll()"><app-icon name="download" [size]="16" /> Exportar copia</button>
            <label class="btn" style="margin:0"><app-icon name="upload" [size]="16" /> Importar copia<input type="file" accept="application/json,.json" hidden (change)="importAll($event)"></label>
          </div>
          <div class="divider"></div>
          <div class="row">
            <button class="btn btn-ghost" (click)="loadDemo()">🧪 Cargar datos de ejemplo</button>
            <button class="btn btn-danger" (click)="wipe()"><app-icon name="trash" [size]="16" /> Borrar todos mis datos</button>
          </div>
        </div>
      </div>
      <div>
        <div class="card" style="text-align:center">
          <img src="img/logo.svg" alt="POCOPESCAS" style="max-width:280px;margin:0 auto 10px">
          <p class="muted small">Versión 2.0 · Angular {{ ngVersion }} · Diario de pesca inteligente</p>
        </div>
        <div class="card">
          <h3>Cómo funciona el índice</h3>
          <p class="small">Cada hora recibe una puntuación de 0 a 100 combinando:</p>
          <ul class="small">
            <li><b>Periodos solunares</b> (tránsitos, salida y puesta de la luna)</li>
            <li><b>Luz</b>: alba y ocaso, según la especie</li>
            <li><b>Fase lunar</b></li>
            <li><b>Presión</b> y su tendencia en 3 h</li>
            <li><b>Viento, oleaje y lluvia</b></li>
            <li><b>Temporada y temperatura del agua</b> de la especie objetivo</li>
            <li><b>Tus hábitos</b>: a partir de 4 sesiones, el índice se ajusta con las condiciones en las que más pescas tú.</li>
          </ul>
        </div>
        <div class="card">
          <h3>Créditos</h3>
          <p class="small">Meteo y mar: <a href="https://open-meteo.com" target="_blank" rel="noopener">Open-Meteo</a> · Mapas: <a href="https://www.openstreetmap.org" target="_blank" rel="noopener">OpenStreetMap</a>, Esri, <a href="https://www.openseamap.org" target="_blank" rel="noopener">OpenSeaMap</a> · <a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a> · <a href="https://github.com/mourner/suncalc" target="_blank" rel="noopener">SunCalc</a> · <a href="https://www.chartjs.org" target="_blank" rel="noopener">Chart.js</a></p>
          <p class="small muted">Pesca siempre con licencia y respetando tallas, cupos y zonas protegidas.</p>
        </div>
      </div>
    </div>`
})
export class ProfilePage {
  protected auth = inject(AuthService);
  protected store = inject(StoreService);
  protected ui = inject(UiService);
  private comp = inject(CompetitionService);
  private router = inject(Router);
  protected species = SPECIES;
  protected ngVersion = '22';
  protected themes: [Theme, string][] = [['auto', '🖥️ Automático'], ['light', '☀️ Claro'], ['dark', '🌙 Oscuro']];
  protected since = computed(() => {
    const first = this.store.data().sessions.map(s => s.date).sort()[0];
    return first ? ` · pescando desde ${fmtDate(first, { month: 'long', year: 'numeric' })}` : '';
  });

  async exportAll() {
    download(`pocopescas-${this.auth.user()!.username}-${isoDate()}.json`, await this.store.exportAll());
    this.ui.toast('Copia exportada 💾', 'ok');
  }
  async importAll(e: Event) {
    const input = e.target as HTMLInputElement, file = input.files?.[0];
    if (!file) return;
    try { await this.store.importAll(await file.text()); this.ui.toast('Datos importados ✅', 'ok'); }
    catch (err) { this.ui.toast((err as Error).message, 'err'); }
    input.value = '';
  }
  async loadDemo() {
    if (!(await this.ui.confirm('Se añadirán spots, material y ~36 sesiones de ejemplo en Benidorm, y rivales de ejemplo en la competición. Tus datos se conservan.', { ok: 'Cargar' }))) return;
    this.store.replace(withDemoData);
    this.comp.loadExampleRivals();
    this.ui.toast('Datos de ejemplo cargados 🧪', 'ok');
  }
  async wipe() {
    if (!(await this.ui.confirm('¿Borrar TODAS tus sesiones, spots, equipo y fotos? Esta acción no se puede deshacer.', { ok: 'Borrar todo', danger: true }))) return;
    await this.store.wipe();
    this.ui.toast('Datos borrados');
    this.router.navigateByUrl('/inicio');
  }
}
