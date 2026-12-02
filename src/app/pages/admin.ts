/* Panel de administración: resumen, usuarios, contenido, anuncios y analíticas */
import { Component, computed, inject, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ChartConfiguration } from 'chart.js';
import { AdminService, AdminUser, Announcement, Visit } from '../core/admin.service';
import { CommunityService } from '../core/community.service';
import { totalCatches } from '../core/store.service';
import { UiService } from '../core/ui.service';
import { cssVar, fmtDate, isoDate } from '../core/utils';
import { ChartView } from '../shared/chart';
import { HBar, HBars, Icon, PhotoDirective } from '../shared/ui';

type Tab = 'resumen' | 'usuarios' | 'contenido' | 'anuncios' | 'analiticas';
const KIND_LABEL: Record<string, string> = {
  humano: '🧑 Persona', 'humano-ia': '🧑‍💻 Persona desde IA', ia: '🤖 Agente IA', buscador: '🔎 Buscador', bot: '🕷️ Bot', automatizado: '🦾 Automatizado'
};
const fmtDT = (iso: string | null) => (iso ? new Date(iso).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
const count = <T>(arr: T[], key: (x: T) => string | null | undefined, max = 10): HBar[] => {
  const m: Record<string, number> = {};
  for (const x of arr) { const k = key(x); if (k) m[k] = (m[k] || 0) + 1; }
  return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, max).map(([label, value]) => ({ label, value }));
};

@Component({
  selector: 'app-admin',
  imports: [RouterLink, ChartView, HBars, Icon, PhotoDirective],
  template: `
    <div class="page-head">
      <div><h1>🛡️ Administración</h1><p>Solo visible para administradores. Cada acción se verifica en el servidor.</p></div>
      <button class="btn btn-ghost" (click)="reload()"><app-icon name="refresh" [size]="16" /> Recargar</button>
    </div>
    <div class="tabs">
      @for (t of tabs; track t[0]) { <button [class.active]="tab() === t[0]" (click)="tab.set(t[0])">{{ t[1] }}</button> }
    </div>

    @switch (tab()) {
      @case ('resumen') {
        @if (users.hasValue()) {
          @let k = kpis();
          <div class="kpis">
            <div class="kpi"><div class="label">Usuarios</div><div class="value">{{ k.users }}</div><div class="sub">{{ k.confirmed }} confirmados</div></div>
            <div class="kpi"><div class="label">Activos 7 días</div><div class="value">{{ k.active7 }}</div><div class="sub">han entrado esta semana</div></div>
            <div class="kpi"><div class="label">Altas 30 días</div><div class="value">{{ k.new30 }}</div><div class="sub">cuentas nuevas</div></div>
            <div class="kpi"><div class="label">Sesiones</div><div class="value">{{ k.sessions }}</div><div class="sub">{{ k.catches }} capturas</div></div>
            <div class="kpi"><div class="label">Bloqueados</div><div class="value">{{ k.blocked }}</div><div class="sub">usuarios</div></div>
            <div class="kpi"><div class="label">Visitas 7 días</div><div class="value">{{ visits7.hasValue() ? visits7.value().length : '…' }}</div><div class="sub">{{ visits7Humans() }} de personas</div></div>
          </div>
          <div class="layout-2 mt">
            <div class="card"><div class="card-title"><h3>Últimas altas</h3></div>
              @for (u of users.value().slice(0, 8); track u.user_id) {
                <div class="row between feed-row"><span>{{ u.avatar || '🎣' }} <b>{{ u.name || u.email }}</b> <span class="muted small">&#64;{{ u.username }}</span></span><span class="muted small">{{ date(u.created_at) }}</span></div>
              }
            </div>
            <div class="card"><div class="card-title"><h3>Pescadores más activos</h3></div>
              <app-hbars [rows]="topFishers()" color="var(--s1)" />
            </div>
          </div>
        } @else if (users.error()) { <div class="callout">⚠️ {{ errorMsg(users.error()) }}</div> }
        @else { <div class="loading-box"><span class="spinner"></span> Cargando…</div> }
      }

      @case ('usuarios') {
        <div class="filters"><input type="search" placeholder="Buscar por nombre, usuario o email…" (input)="q.set($any($event.target).value)"></div>
        @if (users.hasValue()) {
          <div class="card table-wrap" style="padding:0"><table class="tbl">
            <thead><tr><th>Usuario</th><th>Email</th><th>Alta</th><th>Último acceso</th><th>Sesiones</th><th>Capturas</th><th>Estado</th><th></th></tr></thead>
            <tbody>
              @for (u of filteredUsers(); track u.user_id) {
                <tr>
                  <td>{{ u.avatar || '🎣' }} <b>{{ u.name || '—' }}</b><div class="muted small">&#64;{{ u.username || '—' }}</div></td>
                  <td class="small">{{ u.email }}</td>
                  <td class="small">{{ date(u.created_at) }}</td>
                  <td class="small">{{ dt(u.last_sign_in_at) }}</td>
                  <td>{{ u.sessions }}</td><td>{{ u.catches }}</td>
                  <td>
                    @if (u.is_admin) { <span class="tag accent">Admin</span> }
                    @else if (u.blocked) { <span class="tag" style="background:color-mix(in srgb,var(--bad) 15%,transparent);color:var(--bad)">Bloqueado</span> }
                    @else if (!u.confirmed) { <span class="tag">Sin confirmar</span> }
                    @else { <span class="tag ok">Activo</span> }
                  </td>
                  <td style="white-space:nowrap">
                    @if (!u.is_admin) {
                      <button class="btn btn-ghost btn-sm" (click)="toggleBlock(u)">{{ u.blocked ? 'Desbloquear' : 'Bloquear' }}</button>
                      <button class="btn btn-danger btn-sm" (click)="removeUser(u)" title="Eliminar cuenta"><app-icon name="trash" [size]="14" /></button>
                    }
                  </td>
                </tr>
              } @empty { <tr><td colspan="8" class="muted">Sin usuarios.</td></tr> }
            </tbody>
          </table></div>
        } @else if (users.error()) { <div class="callout">⚠️ {{ errorMsg(users.error()) }}</div> }
        @else { <div class="loading-box"><span class="spinner"></span> Cargando usuarios…</div> }
      }

      @case ('contenido') {
        <p class="muted">Últimas sesiones publicadas por la comunidad. Puedes eliminar las que no sean apropiadas (también se borran sus fotos).</p>
        <div class="card table-wrap" style="padding:0"><table class="tbl">
          <thead><tr><th>Foto</th><th>Autor</th><th>Fecha</th><th>Capturas</th><th>Lugar</th><th></th></tr></thead>
          <tbody>
            @for (f of feed(); track f.user.username + f.session.id) {
              <tr>
                <td>@if (photoOf(f.session); as p) { <img [appPhoto]="p" alt="" class="adm-thumb" (click)="zoom($event)"> } @else { <span class="muted">—</span> }</td>
                <td>{{ f.user.avatar }} {{ f.user.name }}</td>
                <td class="small">{{ date(f.session.date) }}</td>
                <td class="small">{{ catchesText(f.session) }}</td>
                <td class="small">{{ f.session.spotName || '—' }}</td>
                <td style="white-space:nowrap">
                  <a class="btn btn-ghost btn-sm" [routerLink]="f.mine ? ['/sesion', f.session.id] : ['/comunidad', f.user.username, f.session.id]">Ver</a>
                  <button class="btn btn-danger btn-sm" (click)="removeSession(f.user.username, f.session.id)"><app-icon name="trash" [size]="14" /></button>
                </td>
              </tr>
            } @empty { <tr><td colspan="6" class="muted">Sin contenido.</td></tr> }
          </tbody>
        </table></div>
      }

      @case ('anuncios') {
        <div class="layout-2">
          <div class="card">
            <h3>Nuevo anuncio</h3>
            <p class="small muted">Aparece como un aviso arriba del todo para todos los usuarios.</p>
            <div class="field"><textarea maxlength="500" placeholder="Ej. ¡Este sábado concurso de calamar en el puerto de Benidorm! 🦑" [value]="annText()" (input)="annText.set($any($event.target).value)"></textarea></div>
            <div class="row between">
              <div class="chips">@for (l of levels; track l[0]) { <button class="chip" [class.active]="annLevel() === l[0]" (click)="annLevel.set(l[0])">{{ l[1] }}</button> }</div>
              <button class="btn btn-primary" (click)="publish()" [disabled]="!annText().trim()">Publicar</button>
            </div>
          </div>
          <div class="card">
            <h3>Anuncios</h3>
            @for (a of admin.announcements.value() ?? []; track a.id) {
              <div class="gear-item" style="margin-bottom:8px">
                <span class="g-ico">{{ levelIcon(a.level) }}</span>
                <div class="g-main"><b style="font-weight:600">{{ a.message }}</b><span class="muted small">{{ dt(a.created_at) }} · {{ a.active ? 'visible' : 'oculto' }}</span></div>
                <button class="btn btn-ghost btn-sm" (click)="admin.setAnnouncementActive(a.id, !a.active)">{{ a.active ? 'Ocultar' : 'Mostrar' }}</button>
                <button class="btn btn-danger btn-sm" (click)="admin.deleteAnnouncement(a.id)"><app-icon name="trash" [size]="14" /></button>
              </div>
            } @empty { <p class="muted">No hay anuncios.</p> }
          </div>
        </div>
      }

      @case ('analiticas') {
        <div class="row between" style="margin-bottom:14px">
          <div class="chips">@for (d of periods; track d[0]) { <button class="chip" [class.active]="days() === d[0]" (click)="days.set(d[0])">{{ d[1] }}</button> }</div>
          <button class="btn btn-ghost btn-sm" (click)="purge()">Borrar historial</button>
        </div>
        @if (visits.hasValue()) {
          @let a = stats();
          <div class="kpis">
            <div class="kpi"><div class="label">Páginas vistas</div><div class="value">{{ a.views }}</div><div class="sub">{{ a.sessions }} visitas (sesiones)</div></div>
            <div class="kpi"><div class="label">Personas</div><div class="value">{{ a.humans }}</div><div class="sub">visitas de humanos</div></div>
            <div class="kpi"><div class="label">Desde IAs</div><div class="value">{{ a.fromAi }}</div><div class="sub">personas que llegan desde ChatGPT, Perplexity…</div></div>
            <div class="kpi"><div class="label">Agentes IA</div><div class="value">{{ a.ai }}</div><div class="sub">IA o navegador automatizado</div></div>
            <div class="kpi"><div class="label">Bots</div><div class="value">{{ a.bots }}</div><div class="sub">buscadores, vistas previas…</div></div>
            <div class="kpi"><div class="label">Usuarios con sesión</div><div class="value">{{ a.logged }}</div><div class="sub">distintos</div></div>
          </div>
          <div class="card mt">
            <div class="card-title"><h3>Visitas por día</h3><span class="muted small">sesiones únicas</span></div>
            <app-chart [config]="dailyChart()" label="Visitas por día y tipo" />
          </div>
          <div class="grid-2 mt analytics-grid">
            <div class="card"><h3>Tipo de visitante</h3><app-hbars [rows]="a.byKind" color="var(--s1)" /></div>
            <div class="card"><h3>IAs detectadas</h3><app-hbars [rows]="a.byAi" color="var(--s2)" /></div>
            <div class="card"><h3>De dónde vienen</h3><app-hbars [rows]="a.byRef" color="var(--s3)" /></div>
            <div class="card"><h3>Páginas más vistas</h3><app-hbars [rows]="a.byPath" color="var(--s1)" /></div>
            <div class="card"><h3>Países</h3><app-hbars [rows]="a.byCountry" color="var(--s7)" /></div>
            <div class="card"><h3>Dispositivo · navegador · sistema</h3><app-hbars [rows]="a.byDevice" color="var(--s4)" /></div>
          </div>
          <div class="card mt">
            <div class="card-title"><h3>Últimas visitas</h3></div>
            <div class="table-wrap"><table class="tbl">
              <thead><tr><th>Cuándo</th><th>Tipo</th><th>Agente / origen</th><th>Página</th><th>Dispositivo</th><th>País</th><th>Usuario</th></tr></thead>
              <tbody>
                @for (v of visits.value().slice(0, 60); track v.id) {
                  <tr [title]="v.user_agent">
                    <td class="small">{{ dt(v.created_at) }}</td><td>{{ kindLabel(v.kind) }}</td>
                    <td class="small">{{ v.agent || v.referrer || '—' }}</td><td class="small">{{ v.path }}</td>
                    <td class="small">{{ v.device }} · {{ v.browser }} · {{ v.os }}</td><td>{{ v.country || '—' }}</td><td class="small">{{ v.username || '—' }}</td>
                  </tr>
                } @empty { <tr><td colspan="7" class="muted">Aún no hay visitas registradas en este periodo.</td></tr> }
              </tbody>
            </table></div>
          </div>
          <div class="callout">ℹ️ <b>Sobre las IAs:</b> se detectan los agentes de IA y navegadores automatizados que ejecutan la web, y las personas que llegan desde un chat de IA.
            Los rastreadores que solo descargan el HTML sin ejecutarlo (GPTBot, ClaudeBot, PerplexityBot…) no son visibles en una web alojada en GitHub Pages.
            Para verlos habría que poner Cloudflare delante con un dominio propio (ver README).</div>
        } @else if (visits.error()) { <div class="callout">⚠️ {{ errorMsg(visits.error()) }}</div> }
        @else { <div class="loading-box"><span class="spinner"></span> Cargando analíticas…</div> }
      }
    }`
})
export class AdminPage {
  protected admin = inject(AdminService);
  private community = inject(CommunityService);
  private ui = inject(UiService);

  protected tabs: [Tab, string][] = [['resumen', 'Resumen'], ['usuarios', 'Usuarios'], ['contenido', 'Contenido'], ['anuncios', 'Anuncios'], ['analiticas', 'Analíticas']];
  protected periods: [number, string][] = [[1, '24 h'], [7, '7 días'], [30, '30 días'], [90, '90 días']];
  protected levels: [Announcement['level'], string][] = [['info', 'ℹ️ Info'], ['aviso', '⚠️ Aviso'], ['evento', '🎉 Evento']];
  protected tab = signal<Tab>('resumen');
  protected q = signal('');
  protected days = signal(7);
  protected annText = signal('');
  protected annLevel = signal<Announcement['level']>('info');
  private tick = signal(0);

  protected users = resource({ params: () => this.tick(), loader: () => this.admin.users() });
  protected visits = resource({ params: () => ({ d: this.days(), t: this.tick() }), loader: ({ params }) => this.admin.visits(params.d) });
  protected visits7 = resource({ params: () => this.tick(), loader: () => this.admin.visits(7) });

  protected date = (d: string) => fmtDate(d.slice(0, 10), { day: 'numeric', month: 'short', year: '2-digit' });
  protected dt = fmtDT;
  protected kindLabel = (k: string) => KIND_LABEL[k] || k;
  protected levelIcon = (l: string) => ({ info: 'ℹ️', aviso: '⚠️', evento: '🎉' })[l] || 'ℹ️';
  protected errorMsg = (e: unknown) => ((e as Error)?.message || 'Error').includes('administradores') ? 'No tienes permisos de administrador.' : (e as Error)?.message;

  constructor() { this.community.refresh(); }

  reload() { this.tick.update(v => v + 1); this.community.refresh(); this.admin.refreshAnnouncements(); }

  /* ---- resumen ---- */
  protected kpis = computed(() => {
    const us = this.users.value() ?? [];
    const now = Date.now();
    return {
      users: us.length, confirmed: us.filter(u => u.confirmed).length, blocked: us.filter(u => u.blocked).length,
      active7: us.filter(u => u.last_sign_in_at && now - +new Date(u.last_sign_in_at) < 7 * 864e5).length,
      new30: us.filter(u => now - +new Date(u.created_at) < 30 * 864e5).length,
      sessions: us.reduce((a, u) => a + u.sessions, 0), catches: us.reduce((a, u) => a + u.catches, 0)
    };
  });
  protected topFishers = computed(() => (this.users.value() ?? []).filter(u => u.catches > 0).sort((a, b) => b.catches - a.catches).slice(0, 8)
    .map(u => ({ label: `${u.avatar || '🎣'} ${u.name || u.username}`, value: u.catches, sub: `${u.sessions} ses.` })));
  protected visits7Humans = computed(() => new Set((this.visits7.value() ?? []).filter(v => v.kind.startsWith('humano')).map(v => v.session_id)).size + ' visitas');

  /* ---- usuarios ---- */
  protected filteredUsers = computed(() => {
    const q = this.q().trim().toLowerCase();
    return (this.users.value() ?? []).filter(u => !q || [u.name, u.username, u.email].join(' ').toLowerCase().includes(q));
  });
  async toggleBlock(u: AdminUser) {
    const block = !u.blocked;
    if (block && !(await this.ui.confirm(`¿Bloquear a ${u.name || u.email}? No podrá publicar y dejará de verse en la comunidad.`, { ok: 'Bloquear', danger: true }))) return;
    try { await this.admin.setBlocked(u.user_id, block); this.ui.toast(block ? 'Usuario bloqueado' : 'Usuario desbloqueado', 'ok'); this.reload(); }
    catch (e) { this.ui.toast((e as Error).message, 'err'); }
  }
  async removeUser(u: AdminUser) {
    if (!(await this.ui.confirm(`¿ELIMINAR la cuenta de ${u.name || u.email} con todas sus sesiones y fotos? No se puede deshacer.`, { ok: 'Eliminar cuenta', danger: true }))) return;
    try { await this.admin.deleteUser(u.user_id); this.ui.toast('Cuenta eliminada', 'ok'); this.reload(); }
    catch (e) { this.ui.toast((e as Error).message, 'err'); }
  }

  /* ---- contenido ---- */
  protected feed = computed(() => this.community.feed().slice(0, 60));
  protected photoOf = (s: { photos: string[]; catches: { photo: string | null }[] }) => s.catches.find(c => c.photo)?.photo || s.photos[0] || null;
  protected catchesText = (s: Parameters<typeof totalCatches>[0] & { catches: { species: string }[] }) =>
    totalCatches(s) ? `${totalCatches(s)} · ${[...new Set(s.catches.map(c => c.species))].slice(0, 3).join(', ')}` : 'Bolo';
  zoom(e: Event) { const src = (e.target as HTMLImageElement).src; if (src) this.ui.lightboxSrc.set(src); }
  async removeSession(username: string, id: string) {
    if (!(await this.ui.confirm('¿Eliminar esta sesión y sus fotos?', { ok: 'Eliminar', danger: true }))) return;
    try { await this.admin.deleteSession(username, id); this.ui.toast('Sesión eliminada', 'ok'); this.reload(); }
    catch (e) { this.ui.toast((e as Error).message, 'err'); }
  }

  /* ---- anuncios ---- */
  async publish() {
    try { await this.admin.createAnnouncement(this.annText().trim(), this.annLevel()); this.annText.set(''); this.ui.toast('Anuncio publicado 📣', 'ok'); }
    catch (e) { this.ui.toast((e as Error).message, 'err'); }
  }

  /* ---- analíticas ---- */
  async purge() {
    if (!(await this.ui.confirm('¿Borrar todo el historial de visitas?', { ok: 'Borrar', danger: true }))) return;
    try { await this.admin.purgeVisits(); this.reload(); } catch (e) { this.ui.toast((e as Error).message, 'err'); }
  }
  protected stats = computed(() => {
    const vs: Visit[] = this.visits.value() ?? [];
    const bySession = new Map<string, Visit>();
    for (const v of [...vs].reverse()) if (!bySession.has(v.session_id)) bySession.set(v.session_id, v);
    const ss = [...bySession.values()];
    const n = (k: string[]) => ss.filter(v => k.includes(v.kind)).length;
    return {
      views: vs.length, sessions: ss.length, humans: n(['humano', 'humano-ia']), fromAi: n(['humano-ia']),
      ai: n(['ia', 'automatizado']), bots: n(['bot', 'buscador']),
      logged: new Set(vs.map(v => v.username).filter(Boolean)).size,
      byKind: count(ss, v => KIND_LABEL[v.kind] || v.kind),
      byAi: count(ss.filter(v => ['ia', 'automatizado', 'humano-ia'].includes(v.kind)), v => (v.kind === 'humano-ia' ? 'Personas desde ' : '') + v.agent),
      byRef: count(ss, v => v.referrer || 'Directo / app'),
      byPath: count(vs, v => v.path),
      byCountry: count(ss, v => v.country),
      byDevice: count(ss, v => `${v.device} · ${v.browser} · ${v.os}`)
    };
  });
  protected dailyChart = computed<ChartConfiguration>(() => {
    this.ui.theme();
    const vs = this.visits.value() ?? [];
    const days: string[] = [];
    const n = Math.max(1, this.days());
    for (let i = n - 1; i >= 0; i--) days.push(isoDate(new Date(Date.now() - i * 864e5)));
    const seen = new Set<string>();
    const series = { h: days.map(() => 0), hia: days.map(() => 0), ia: days.map(() => 0), b: days.map(() => 0) };
    for (const v of [...vs].reverse()) {
      const d = isoDate(new Date(v.created_at)), key = d + v.session_id;
      if (seen.has(key)) continue; seen.add(key);
      const i = days.indexOf(d); if (i < 0) continue;
      if (v.kind === 'humano') series.h[i]++; else if (v.kind === 'humano-ia') series.hia[i]++;
      else if (v.kind === 'ia' || v.kind === 'automatizado') series.ia[i]++; else series.b[i]++;
    }
    const labels = n === 1 ? ['Hoy'] : days.map(d => `${+d.slice(8)}/${+d.slice(5, 7)}`);
    const text2 = cssVar('--text-2'), border = cssVar('--border'), surface = cssVar('--surface');
    const ds = (label: string, data: number[], color: string) => ({ label, data, backgroundColor: cssVar(color), borderColor: surface, borderWidth: 1, borderRadius: 3, maxBarThickness: 26 });
    return {
      type: 'bar',
      data: { labels, datasets: [ds('Personas', series.h, '--s1'), ds('Personas desde IA', series.hia, '--s3'), ds('Agentes IA', series.ia, '--s2'), ds('Bots y buscadores', series.b, '--s4')] },
      options: {
        maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
        plugins: { legend: { position: 'bottom', labels: { color: text2, boxWidth: 12 } } },
        scales: { x: { stacked: true, ticks: { color: text2, maxRotation: 0, autoSkip: true }, grid: { display: false } }, y: { stacked: true, beginAtZero: true, ticks: { color: text2, precision: 0 }, grid: { color: border } } }
      }
    };
  });
}
