import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AnalyticsService } from './core/analytics.service';
import { UiService } from './core/ui.service';
import { Modal } from './shared/ui';

/** Raíz: router + capas globales (toasts, confirmaciones y visor de fotos) */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Modal],
  template: `
    <router-outlet />

    <div class="toasts" aria-live="polite">
      @for (t of ui.toasts(); track t.id) { <div class="toast" [class]="'toast ' + t.type">{{ t.msg }}</div> }
    </div>

    @if (ui.confirmReq(); as c) {
      <app-modal (closed)="ui.answer(false)">
        <p style="font-size:1.05rem;font-weight:600">{{ c.msg }}</p>
        <div class="modal-actions">
          <button class="btn btn-ghost" (click)="ui.answer(false)">Cancelar</button>
          <button class="btn" [class.btn-danger]="c.danger" [class.btn-primary]="!c.danger" (click)="ui.answer(true)">{{ c.ok }}</button>
        </div>
      </app-modal>
    }

    @if (ui.lightboxSrc(); as src) {
      <app-modal [wide]="true" (closed)="ui.lightboxSrc.set(null)">
        <div class="lightbox"><img [src]="src" alt="Foto"></div>
      </app-modal>
    }`
})
export class App {
  protected ui = inject(UiService);
  constructor() { inject(AnalyticsService).start(); }
}
