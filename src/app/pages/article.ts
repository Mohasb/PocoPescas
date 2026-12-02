/* Lectura de un artículo */
import { Component, computed, effect, inject, input } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { ARTICLES } from '../data/articles';
import { fmtDate } from '../core/utils';
import { Icon, SafeHtmlPipe } from '../shared/ui';

@Component({
  selector: 'app-article',
  imports: [RouterLink, Icon, SafeHtmlPipe],
  template: `
    @if (a(); as a) {
      <article class="article">
        <a routerLink="/articulos" class="small"><app-icon name="back" [size]="14" /> Artículos</a>
        <h1 class="mt">{{ a.title }}</h1>
        <p class="muted">{{ a.subtitle }}</p>
        <p class="small muted">{{ date(a.date) }} · {{ a.readMin }} min de lectura · @for (t of a.tags; track t) { <span class="tag">{{ t }}</span> }</p>
        <img class="cover" [src]="a.cover" alt="">
        <div class="content" [innerHTML]="a.body | safeHtml"></div>
        <div class="divider"></div>
        <h2>Sigue leyendo</h2>
        <div class="cards">
          @for (r of related(); track r.id) {
            <a class="card article-card" [routerLink]="['/articulo', r.id]"><img [src]="r.cover" alt="" loading="lazy"><div class="body"><h3>{{ r.title }}</h3><p class="muted small" style="margin:0">{{ r.subtitle }}</p></div></a>
          }
        </div>
      </article>
    } @else {
      <div class="card empty"><p>Artículo no encontrado.</p><a class="btn" routerLink="/articulos">Ver artículos</a></div>
    }`
})
export class ArticlePage {
  readonly id = input.required<string>();
  private title = inject(Title);
  protected a = computed(() => ARTICLES.find(x => x.id === this.id()) ?? null);
  constructor() { effect(() => { const a = this.a(); if (a) this.title.setTitle(a.title + ' · POCOPESCAS'); }); }
  protected related = computed(() => {
    const a = this.a();
    if (!a) return [];
    const others = ARTICLES.filter(x => x.id !== a.id);
    return [...others.filter(x => x.tags.some(t => a.tags.includes(t))), ...others].filter((x, i, arr) => arr.indexOf(x) === i).slice(0, 3);
  });
  protected date = (d: string) => fmtDate(d, { day: 'numeric', month: 'long', year: 'numeric' });
}
