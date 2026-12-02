/* Artículos y curiosidades */
import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ARTICLES } from '../data/articles';
import { fmtDate } from '../core/utils';

@Component({
  selector: 'app-articles',
  imports: [RouterLink],
  template: `
    <div class="page-head"><div><h1>Artículos y curiosidades</h1><p>Guías, técnicas y secretos del mar.</p></div></div>
    <div class="chips" style="margin-bottom:16px">
      <button class="chip" [class.active]="tag() === ''" (click)="tag.set('')">Todos</button>
      @for (t of tags; track t) { <button class="chip" [class.active]="tag() === t" (click)="tag.set(t)">{{ t }}</button> }
    </div>
    <div class="cards">
      @for (a of list(); track a.id) {
        <a class="card article-card" [class.featured]="!tag() && a.featured" [routerLink]="['/articulo', a.id]">
          <img [src]="a.cover" alt="" loading="lazy">
          <div class="body">
            <div class="chips">@for (t of a.tags.slice(0, 3); track t) { <span class="tag">{{ t }}</span> }</div>
            <h3 class="mt">{{ a.title }}</h3>
            <p class="muted small" style="margin:0">{{ a.subtitle }}</p>
            <p class="muted small" style="margin:.5rem 0 0">{{ date(a.date) }} · {{ a.readMin }} min de lectura</p>
          </div>
        </a>
      }
    </div>`
})
export class ArticlesPage {
  protected tags = [...new Set(ARTICLES.flatMap(a => a.tags))];
  protected tag = signal('');
  protected list = computed(() => ARTICLES.filter(a => !this.tag() || a.tags.includes(this.tag())).sort((a, b) => b.date.localeCompare(a.date)));
  protected date = (d: string) => fmtDate(d, { day: 'numeric', month: 'long', year: 'numeric' });
}
