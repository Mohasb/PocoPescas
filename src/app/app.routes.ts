import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, Routes, TitleStrategy } from '@angular/router';
import { adminGuard, authGuard, loginGuard } from './core/auth.guard';
import { Shell } from './layout/shell';

export const routes: Routes = [
  { path: 'login', canActivate: [loginGuard], title: 'Entrar', loadComponent: () => import('./pages/login').then(m => m.LoginPage) },
  {
    path: '', component: Shell, canActivate: [authGuard], canActivateChild: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'inicio' },
      { path: 'inicio', title: 'Inicio', loadComponent: () => import('./pages/home').then(m => m.HomePage) },
      { path: 'prevision', title: 'Previsión', loadComponent: () => import('./pages/forecast').then(m => m.ForecastPage) },
      { path: 'mapa', title: 'Mapa', loadComponent: () => import('./pages/map').then(m => m.MapPage) },
      { path: 'diario', title: 'Diario', loadComponent: () => import('./pages/journal').then(m => m.JournalPage) },
      { path: 'nueva', title: 'Nueva sesión', loadComponent: () => import('./pages/session-form').then(m => m.SessionFormPage) },
      { path: 'sesion/:id', title: 'Sesión', loadComponent: () => import('./pages/session-detail').then(m => m.SessionDetailPage) },
      { path: 'sesion/:id/editar', title: 'Editar sesión', loadComponent: () => import('./pages/session-form').then(m => m.SessionFormPage) },
      { path: 'comunidad', title: 'Comunidad', loadComponent: () => import('./pages/community').then(m => m.CommunityPage) },
      { path: 'comunidad/:user/:id', title: 'Sesión', loadComponent: () => import('./pages/session-detail').then(m => m.SessionDetailPage) },
      { path: 'competicion', title: 'Competición', loadComponent: () => import('./pages/competition').then(m => m.CompetitionPage) },
      { path: 'estadisticas', title: 'Estadísticas', loadComponent: () => import('./pages/stats').then(m => m.StatsPage) },
      { path: 'especies', title: 'Especies', loadComponent: () => import('./pages/species').then(m => m.SpeciesPage) },
      { path: 'especies/:id', title: 'Especies', loadComponent: () => import('./pages/species').then(m => m.SpeciesPage) },
      { path: 'articulos', title: 'Artículos', loadComponent: () => import('./pages/articles').then(m => m.ArticlesPage) },
      { path: 'articulo/:id', title: 'Artículo', loadComponent: () => import('./pages/article').then(m => m.ArticlePage) },
      { path: 'equipo', title: 'Mi equipo', loadComponent: () => import('./pages/gear').then(m => m.GearPage) },
      { path: 'admin', title: 'Administración', canActivate: [adminGuard], loadComponent: () => import('./pages/admin').then(m => m.AdminPage) },
      { path: 'perfil', title: 'Perfil', loadComponent: () => import('./pages/profile').then(m => m.ProfilePage) }
    ]
  },
  { path: '**', redirectTo: '' }
];

@Injectable({ providedIn: 'root' })
export class PocoTitleStrategy extends TitleStrategy {
  private title = inject(Title);
  override updateTitle(snapshot: RouterStateSnapshot) {
    const t = this.buildTitle(snapshot);
    this.title.setTitle(t ? `${t} · POCOPESCAS` : 'POCOPESCAS');
  }
}
