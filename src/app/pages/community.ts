/* Comunidad: muro con las sesiones y capturas de todos los pescadores */
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommunityService } from '../core/community.service';
import { UiService } from '../core/ui.service';
import { totalCatches } from '../core/store.service';
import { fmtDate } from '../core/utils';
import { SessionCard } from '../shared/session-card';
import { Icon, PhotoDirective, SpeciesArt } from '../shared/ui';

@Component({
  selector: 'app-community',
  imports: [RouterLink, SessionCard, Icon, PhotoDirective, SpeciesArt],
  template: `
    <div class="page-head">
      <div><h1>👥 Comunidad</h1><p>Las sesiones y capturas de todos los pescadores de POCOPESCAS.</p></div>
      <div class="row">
        <button class="btn btn-accent" (click)="invite()"><app-icon name="share" [size]="16" /> Invitar amigos</button>
        <button class="btn btn-ghost" (click)="community.refresh()" [disabled]="community.remoteUsers.isLoading()">
          <app-icon name="refresh" [size]="16" /> {{ community.remoteUsers.isLoading() ? 'Actualizando…' : 'Actualizar' }}</button>
      </div>
    </div>

    @if (community.kind === 'local') {
      <div class="callout">💾 Ahora mismo la app funciona <b>sin nube</b>: solo ves a quien haya usado POCOPESCAS en este dispositivo.
        Cuando se configure Supabase (ver README), aquí aparecerán todos tus amigos desde cualquier móvil.</div>
    }
    @if (community.remoteUsers.error()) {
      <div class="callout">⚠️ No se pudo conectar con la nube. Mostrando lo que hay en este dispositivo.</div>
    }

    <div class="people">
      <button class="person" [class.active]="who() === ''" (click)="who.set('')"><span class="avatar">🌊</span><b>Todos</b><span class="muted small">{{ community.users().length }} pescadores</span></button>
      @for (u of people(); track u.username) {
        <button class="person" [class.active]="who() === u.username" (click)="who.set(u.username)">
          <span class="avatar">{{ u.avatar }}</span><b>{{ u.name }}</b><span class="muted small">{{ u.catches }} capturas · {{ u.sessions }} sesiones</span>
        </button>
      }
    </div>

    <div class="row between" style="margin:18px 0 12px">
      <div class="tabs" style="margin:0">
        <button [class.active]="view() === 'sesiones'" (click)="view.set('sesiones')">Sesiones</button>
        <button [class.active]="view() === 'capturas'" (click)="view.set('capturas')">Capturas</button>
      </div>
      <label class="check"><input type="checkbox" [checked]="onlyCatches()" (change)="onlyCatches.set($any($event.target).checked)"> Solo con capturas</label>
    </div>

    @if (view() === 'sesiones') {
      @if (feed().length) {
        <div class="cards">
          @for (f of feed(); track f.user.username + f.session.id) {
            <app-session-card [session]="f.session" [owner]="f.user" [link]="f.mine ? null : ['/comunidad', f.user.username, f.session.id]" />
          }
        </div>
        @if (feed().length < total()) { <div class="row mt" style="justify-content:center"><button class="btn" (click)="limit.set(limit() + 24)">Ver más</button></div> }
      } @else { <div class="card empty"><div class="big">🎣</div><p>Todavía no hay sesiones que mostrar.</p></div> }
    } @else {
      <div class="cards" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr))">
        @for (c of catches(); track c.key) {
          <a class="card catch-card" [routerLink]="c.link">
            <div class="thumb">@if (c.photo) { <img [appPhoto]="c.photo" alt=""> } @else { <app-species-art class="art" [name]="c.species" /> }</div>
            <div class="body">
              <b>{{ c.species }}@if (c.count > 1) { ×{{ c.count }} }</b>
              <div class="muted small">{{ c.meta }}</div>
              <div class="owner small"><span class="avatar sm">{{ c.avatar }}</span>{{ c.name }} · {{ c.date }}</div>
            </div>
          </a>
        } @empty { <div class="card empty"><p>No hay capturas todavía.</p></div> }
      </div>
    }`
})
export class CommunityPage {
  protected community = inject(CommunityService);
  protected who = signal('');
  protected view = signal<'sesiones' | 'capturas'>('sesiones');
  protected onlyCatches = signal(true);
  protected limit = signal(24);

  private ui = inject(UiService);

  constructor() { this.community.refresh(); }

  /** Comparte la web (WhatsApp, Telegram…): el enlace muestra la tarjeta de vista previa */
  async invite() {
    const url = location.origin + location.pathname;
    const text = '🎣 Únete a POCOPESCAS: previsión de pesca, diario de capturas y competición. ¡A ver quién pesca más!';
    try {
      if (navigator.share) await navigator.share({ title: 'POCOPESCAS', text, url });
      else { await navigator.clipboard.writeText(`${text}\n${url}`); this.ui.toast('Enlace copiado: pégalo en WhatsApp 📋', 'ok'); }
    } catch { /* cancelado */ }
  }

  protected people = computed(() => this.community.users().map(u => ({
    username: u.username, name: u.name, avatar: u.avatar,
    sessions: u.data.sessions.length, catches: u.data.sessions.reduce((a, s) => a + totalCatches(s), 0)
  })));
  private filtered = computed(() => this.community.feed().filter(f => (!this.who() || f.user.username === this.who()) && (!this.onlyCatches() || totalCatches(f.session) > 0)));
  protected total = computed(() => this.filtered().length);
  protected feed = computed(() => this.filtered().slice(0, this.limit()));
  protected catches = computed(() => this.filtered().slice(0, 60).flatMap(f => f.session.catches.map(c => ({
    key: f.user.username + c.id, species: c.species, count: c.count, photo: c.photo,
    meta: [c.length ? c.length + ' cm' : '', c.weight ? c.weight + ' kg' : '', c.released ? 'suelta 💙' : ''].filter(Boolean).join(' · ') || '—',
    name: f.user.name, avatar: f.user.avatar, date: fmtDate(f.session.date, { day: 'numeric', month: 'short' }),
    link: f.mine ? ['/sesion', f.session.id] : ['/comunidad', f.user.username, f.session.id]
  }))));
}
