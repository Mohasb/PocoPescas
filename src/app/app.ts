import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter } from 'rxjs';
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
  private sw = inject(SwUpdate);

  constructor() {
    inject(AnalyticsService).start();
    // App instalada (PWA): cuando se publica una versión nueva, se aplica sola
    if (this.sw.isEnabled) {
      this.sw.versionUpdates.pipe(filter((e): e is VersionReadyEvent => e.type === 'VERSION_READY')).subscribe(() => {
        this.ui.toast('Nueva versión de POCOPESCAS. Actualizando… 🎣', 'ok');
        setTimeout(() => document.location.reload(), 1200);
      });
      // Busca actualizaciones al volver a la app y cada 30 min
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') this.sw.checkForUpdate().catch(() => undefined); });
      setInterval(() => this.sw.checkForUpdate().catch(() => undefined), 30 * 60_000);
    }
  }
}
