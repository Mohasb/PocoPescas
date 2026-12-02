/* Competición: ranking, podio, reto del mes, logros y tarjetas de participantes */
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ACHIEVEMENTS, CompetitionService, Metric, Period } from '../core/competition.service';
import { UiService } from '../core/ui.service';
import { download, fmtDate, isoDate } from '../core/utils';
import { Icon, SpeciesArt } from '../shared/ui';

@Component({
  selector: 'app-competition',
  imports: [Icon, RouterLink, SpeciesArt],
  template: `
    <div class="page-head">
      <div><h1>🏆 Competición</h1><p>¿Quién pesca más? Ranking entre amigos por puntos, capturas, peso y piezas.</p></div>
      <div class="row">
        <button class="btn btn-primary" (click)="exportCard()"><app-icon name="download" [size]="16" /> Mi tarjeta</button>
        <label class="btn" style="margin:0"><app-icon name="upload" [size]="16" /> Importar tarjeta<input type="file" accept="application/json,.json" hidden (change)="importCard($event)"></label>
      </div>
    </div>

    <div class="row between" style="margin-bottom:14px">
      <div class="chips">@for (p of periods; track p[0]) { <button class="chip" [class.active]="period() === p[0]" (click)="period.set(p[0])">{{ p[1] }}</button> }</div>
      <div class="tabs" style="margin:0">@for (m of metrics; track m[0]) { <button [class.active]="metric() === m[0]" (click)="metric.set(m[0])">{{ m[1] }}</button> }</div>
    </div>

    <div class="layout-2">
      <div>
        <div class="card">
          @if (podium().length) {
            <div class="podium">
              @for (slot of podiumSlots(); track slot.cls) {
                @if (slot.row; as r) {
                  <div class="place" [class]="'place ' + slot.cls">
                    <div class="av">{{ r.p.avatar }}</div>
                    <div class="name">{{ r.p.name }}</div>
                    <div class="val">{{ r.display }}</div>
                    <div class="block">{{ slot.n }}</div>
                  </div>
                } @else { <div></div> }
              }
            </div>
          } @else {
            <div class="empty"><div class="big">🎣</div><p>Nadie ha pescado nada en este periodo. ¡Es tu oportunidad!</p></div>
          }
        </div>

        <div class="card">
          <div class="card-title"><h3>Clasificación · {{ periodLabel() }}</h3><span class="muted small">{{ rows().length }} participantes</span></div>
          @for (r of rows(); track r.p.username; let i = $index) {
            <div class="rank-row" [class.me]="r.p.source === 'tú'">
              <div class="pos">{{ i < 3 && r.value > 0 ? ['🥇','🥈','🥉'][i] : i + 1 }}</div>
              <div class="av">{{ r.p.avatar }}</div>
              <div style="min-width:0">
                <b>{{ r.p.name }}</b> <span class="tag" [class.accent]="r.p.source === 'tú'" [class.ok]="r.p.source === 'ejemplo'">{{ r.p.source }}</span>
                <div class="muted small">{{ r.catches }} capturas · {{ r.weight.toFixed(1) }} kg · {{ r.species }} especies · {{ r.sessions }} sesiones@if (r.released) { · 💙 {{ r.released }} soltadas }</div>
                <div class="badges">@for (a of r.achievements; track a.id) { <span class="badge-ach" [title]="a.name + ': ' + a.desc">{{ a.icon }}</span> }</div>
              </div>
              <div class="val">{{ r.display }}</div>
            </div>
          }
        </div>
      </div>

      <div>
        <div class="card challenge">
          <div class="card-title"><h3>🎯 Reto del mes</h3></div>
          <div class="row" style="gap:14px;align-items:center">
            <app-species-art [species]="challenge().species" style="width:110px" />
            <div><b style="font-size:1.1rem">{{ challenge().title }}</b><div class="muted small">Gana la pieza más larga registrada este mes.</div></div>
          </div>
          <div class="mt">
            @for (c of challenge().rows.slice(0, 5); track c.p.username; let i = $index) {
              <div class="row between" style="padding:4px 0"><span>{{ ['🥇','🥈','🥉','4º','5º'][i] }} {{ c.p.avatar }} {{ c.p.name }}</span><b>{{ c.best!.length }} cm</b></div>
            } @empty { <p class="muted small" style="margin:0">Todavía nadie lo ha conseguido. <a routerLink="/prevision">Mira cuándo salir →</a></p> }
          </div>
        </div>

        <div class="card">
          <div class="card-title"><h3>🎖️ Mis logros</h3><span class="muted small">{{ myAchievements().size }}/{{ achievements.length }}</span></div>
          <div class="ach-grid">
            @for (a of achievements; track a.id) {
              <div class="ach" [class.locked]="!myAchievements().has(a.id)" [title]="a.desc"><span class="a-ico">{{ a.icon }}</span><div><b class="small">{{ a.name }}</b><div class="muted small">{{ a.desc }}</div></div></div>
            }
          </div>
        </div>

        <div class="card">
          <h3>Cómo se puntúa</h3>
          <ul class="small" style="padding-left:1.2em;margin:0">
            <li><b>10 pts</b> por cada pieza</li>
            <li><b>+0,5 pts</b> por centímetro y <b>+20 pts</b> por kilo</li>
            <li><b>+5 pts</b> por pieza devuelta al mar 💙</li>
            <li><b>+15 pts</b> por cada especie distinta del periodo</li>
          </ul>
        </div>

        <div class="card">
          <h3>Participantes</h3>
          @if (cloud) {
            <p class="small muted">☁️ Compiten automáticamente <b>todos los pescadores de la comunidad</b>, desde cualquier dispositivo. Además puedes importar la <b>tarjeta</b> (archivo .json) de alguien que no use la app.</p>
          } @else {
            <p class="small muted">💾 Sin nube: compiten los usuarios que hayan entrado en este dispositivo y las <b>tarjetas</b> importadas (cada pescador exporta la suya con «Mi tarjeta»).</p>
          }
          @for (c of comp.cards(); track c.username) {
            <div class="row between" style="padding:6px 0;border-bottom:1px solid var(--border)">
              <span>{{ c.avatar }} <b>{{ c.name }}</b> <span class="muted small">{{ c.example ? 'ejemplo' : 'tarjeta del ' + date(c.exported) }}</span></span>
              <button class="btn btn-ghost btn-icon" title="Quitar" (click)="comp.removeCard(c.username)"><app-icon name="x" [size]="16" /></button>
            </div>
          }
          <div class="row mt">
            @if (hasExamples()) { <button class="btn btn-ghost btn-sm" (click)="comp.removeExampleRivals()">Quitar rivales de ejemplo</button> }
            @else { <button class="btn btn-ghost btn-sm" (click)="comp.loadExampleRivals()">🧪 Añadir rivales de ejemplo</button> }
          </div>
        </div>
      </div>
    </div>`
})
export class CompetitionPage {
  protected comp = inject(CompetitionService);
  private ui = inject(UiService);
  protected achievements = ACHIEVEMENTS;
  protected periods: [Period, string][] = [['semana', 'Esta semana'], ['mes', 'Este mes'], ['anio', 'Este año'], ['todo', 'Histórico']];
  protected metrics: [Metric, string][] = [['puntos', 'Puntos'], ['capturas', 'Capturas'], ['peso', 'Peso'], ['pieza', 'Pieza mayor'], ['especies', 'Especies']];
  protected cloud = this.comp.cloud;
  protected period = signal<Period>('mes');
  protected metric = signal<Metric>('puntos');

  constructor() { this.comp.refresh(); }

  protected rows = computed(() => this.comp.ranking(this.period(), this.metric()));
  protected podium = computed(() => this.rows().filter(r => r.value > 0).slice(0, 3));
  protected podiumSlots = computed(() => {
    const p = this.podium();
    return [{ cls: 'p2', n: 2, row: p[1] }, { cls: 'p1', n: 1, row: p[0] }, { cls: 'p3', n: 3, row: p[2] }];
  });
  protected periodLabel = computed(() => this.periods.find(p => p[0] === this.period())![1].toLowerCase());
  protected challenge = computed(() => { this.comp.participants(); return this.comp.monthlyChallenge(); });
  protected myAchievements = computed(() => new Set(this.comp.ranking('todo', 'puntos').find(r => r.p.source === 'tú')?.achievements.map(a => a.id) ?? []));
  protected hasExamples = computed(() => this.comp.cards().some(c => c.example));
  protected date = (iso: string) => fmtDate(iso.slice(0, 10), { day: 'numeric', month: 'short' });

  exportCard() {
    const card = this.comp.myCard();
    download(`pocopescas-tarjeta-${card.username}-${isoDate()}.json`, JSON.stringify(card));
    this.ui.toast('Tarjeta exportada: compártela con tus amigos 🏆', 'ok');
  }

  async importCard(e: Event) {
    const input = e.target as HTMLInputElement, file = input.files?.[0];
    if (!file) return;
    try { const c = this.comp.importCard(await file.text()); this.ui.toast(`${c.name} se une a la competición 🎣`, 'ok'); }
    catch (err) { this.ui.toast((err as Error).message, 'err'); }
    input.value = '';
  }
}
