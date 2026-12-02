/* Estructura principal: barra lateral, barra superior, navegación inferior (móvil) */
import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AdminService } from '../core/admin.service';
import { AuthService } from '../core/auth.service';
import { StoreService } from '../core/store.service';
import { UiService } from '../core/ui.service';
import { Icon } from '../shared/ui';
import { LocationPicker } from './location-picker';

export const NAV = [
  { path: '/inicio', icon: 'home', label: 'Inicio' },
  { path: '/prevision', icon: 'trend', label: 'Previsión' },
  { path: '/mapa', icon: 'map', label: 'Mapa' },
  { path: '/diario', icon: 'book', label: 'Diario' },
  { path: '/comunidad', icon: 'users', label: 'Comunidad' },
  { path: '/competicion', icon: 'trophy', label: 'Competición' },
  { path: '/estadisticas', icon: 'bars', label: 'Estadísticas' },
  { path: '/especies', icon: 'fish', label: 'Especies' },
  { path: '/articulos', icon: 'news', label: 'Artículos' },
  { path: '/equipo', icon: 'bag', label: 'Mi equipo' },
  { path: '/perfil', icon: 'user', label: 'Perfil' }
];

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, LocationPicker],
  template: `
    <div class="shell">
      <aside class="sidebar">
        <a class="brand" routerLink="/inicio"><img src="img/icon.svg" alt=""><div class="brand-name">POCO<span>PESCAS</span></div></a>
        <a class="btn btn-accent btn-new" routerLink="/nueva"><app-icon name="plus" /> Nueva sesión</a>
        @for (n of nav; track n.path) {
          <a class="nav-link" [routerLink]="n.path" routerLinkActive="active"><app-icon [name]="n.icon" /> {{ n.label }}</a>
        }
        @if (admin.isAdmin()) { <a class="nav-link admin-link" routerLink="/admin" routerLinkActive="active"><app-icon name="user" /> Administración</a> }
        <div class="sidebar-foot">
          @if (auth.user(); as u) {
            <div class="user-chip"><div class="avatar">{{ u.avatar }}</div>
              <div><b>{{ u.name }}</b><div class="muted small">&#64;{{ u.username }}</div></div></div>
            <button class="btn btn-ghost btn-sm" style="width:100%" (click)="logout()"><app-icon name="logout" [size]="16" /> Cerrar sesión</button>
          } @else {
            <p class="small muted" style="margin:0 4px 10px">Crea tu cuenta gratis para guardar tus capturas y competir con tus amigos.</p>
            <a class="btn btn-primary btn-sm" style="width:100%" routerLink="/login">Entrar / Crear cuenta</a>
          }
        </div>
      </aside>

      <div class="main">
        <header class="topbar">
          <a class="brand" routerLink="/inicio"><img src="img/icon.svg" alt=""><div class="brand-name">POCO<span>PESCAS</span></div></a>
          <div class="spacer"></div>
          @if (auth.user()) { <button class="sync-pill" [attr.data-s]="store.sync()" [title]="syncTitle()" (click)="store.syncNow()"><span class="sp-ico">{{ syncIcon() }}</span><span class="sp-txt">{{ syncLabel() }}</span></button> }
          @else { <a class="btn btn-primary btn-sm guest-login" routerLink="/login">Entrar</a> }
          <button class="loc-pill" title="Cambiar ubicación" (click)="ui.locationPickerOpen.set(true)"><app-icon name="pin" [size]="16" /> <span>{{ store.activeLoc().name }}</span></button>
          <button class="btn btn-ghost btn-icon" title="Cambiar tema" (click)="toggleTheme()"><app-icon name="sun" [size]="18" /></button>
        </header>
        @if (announcement(); as a) {
          <div class="announcement" [attr.data-level]="a.level">
            <span>{{ a.level === 'aviso' ? '⚠️' : a.level === 'evento' ? '🎉' : '📣' }} {{ a.message }}</span>
            <button class="btn btn-ghost btn-icon" title="Cerrar" (click)="dismiss(a.id)"><app-icon name="x" [size]="16" /></button>
          </div>
        }
        <main class="view"><router-outlet /></main>
      </div>

      <nav class="bottom-nav">
        <a routerLink="/inicio" routerLinkActive="active"><app-icon name="home" [size]="22" />Inicio</a>
        <a routerLink="/prevision" routerLinkActive="active"><app-icon name="trend" [size]="22" />Previsión</a>
        <a routerLink="/nueva" aria-label="Nueva sesión"><span class="fab-mini"><app-icon name="plus" [size]="26" /></span></a>
        <a routerLink="/competicion" routerLinkActive="active"><app-icon name="trophy" [size]="22" />Ranking</a>
        <a href="" (click)="$event.preventDefault(); more.set(true)"><app-icon name="more" [size]="22" />Más</a>
      </nav>
    </div>

    @if (more()) {
      <div class="sheet-back" (click)="more.set(false)"></div>
      <div class="sheet">
        <div class="grid">
          @for (n of moreNav; track n.path) { <a [routerLink]="n.path" (click)="more.set(false)"><app-icon [name]="n.icon" [size]="24" />{{ n.label }}</a> }
          @if (admin.isAdmin()) { <a routerLink="/admin" (click)="more.set(false)"><app-icon name="user" [size]="24" />Admin</a> }
          @if (auth.user()) { <a href="" (click)="$event.preventDefault(); more.set(false); logout()"><app-icon name="logout" [size]="24" />Salir</a> }
          @else { <a routerLink="/login" (click)="more.set(false)"><app-icon name="user" [size]="24" />Entrar</a> }
        </div>
      </div>
    }

    @if (ui.locationPickerOpen()) { <app-location-picker (closed)="ui.locationPickerOpen.set(false)" /> }`
})
export class Shell {
  protected auth = inject(AuthService);
  protected store = inject(StoreService);
  protected ui = inject(UiService);
  protected admin = inject(AdminService);
  protected dismissed = signal<number>(+(localStorage.getItem('pp:annDismissed') || 0));
  protected announcement = computed(() => { const a = this.admin.activeAnnouncement(); return a && a.id !== this.dismissed() ? a : null; });
  dismiss(id: number) { localStorage.setItem('pp:annDismissed', String(id)); this.dismissed.set(id); }
  private router = inject(Router);
  protected nav = NAV;
  protected moreNav = NAV.filter(n => !['/inicio', '/prevision', '/competicion'].includes(n.path));
  protected more = signal(false);
  private static SYNC: Record<string, [string, string]> = {
    local: ['💾 Local', 'Datos guardados solo en este dispositivo'],
    syncing: ['⏳ Sincronizando', 'Guardando en la nube…'],
    synced: ['☁️ Sincronizado', 'Tus datos están en la nube. Toca para sincronizar ahora'],
    pending: ['🕓 Pendiente', 'Hay cambios sin subir (¿sin cobertura?). Toca para reintentar'],
    error: ['⚠️ Sin conexión', 'No se pudo sincronizar. Tus datos están a salvo en el dispositivo. Toca para reintentar']
  };
  protected syncText = computed(() => Shell.SYNC[this.store.sync()][0]);
  protected syncIcon = computed(() => this.syncText().split(' ')[0]);
  protected syncLabel = computed(() => this.syncText().split(' ').slice(1).join(' '));
  protected syncTitle = computed(() => Shell.SYNC[this.store.sync()][1]);

  toggleTheme() { this.ui.setTheme(this.ui.isDark() ? 'light' : 'dark'); }

  async logout() {
    if (!(await this.ui.confirm('¿Cerrar sesión?', { ok: 'Salir' }))) return;
    await this.auth.logout();
    this.store.reset();
    this.router.navigateByUrl('/inicio');
  }
}
