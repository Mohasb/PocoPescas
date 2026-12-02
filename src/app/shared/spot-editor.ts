/* Modal para crear / editar un spot */
import { Component, inject, input, output, signal } from '@angular/core';
import { SPOT_TYPES } from '../data/species';
import { Spot } from '../core/models';
import { StoreService } from '../core/store.service';
import { UiService } from '../core/ui.service';
import { Modal } from './ui';

export type SpotDraft = Partial<Spot> & { lat: number; lng: number };

@Component({
  selector: 'app-spot-editor',
  imports: [Modal],
  template: `
    <app-modal [title]="spot().id ? '✏️ Editar spot' : '⭐ Nuevo spot'" (closed)="closed.emit()">
      <form (submit)="$event.preventDefault(); save()">
        <div class="field"><label>Nombre</label><input required [value]="name()" (input)="name.set($any($event.target).value)" placeholder="Ej. Punta de la escollera"></div>
        <div class="grid-2">
          <div class="field"><label>Tipo</label>
            <select (change)="type.set($any($event.target).value)">@for (t of types; track t) { <option [selected]="t === type()">{{ t }}</option> }</select></div>
          <div class="field"><label>Coordenadas</label><input [value]="coords()" (input)="coords.set($any($event.target).value)"></div>
        </div>
        <div class="field"><label>Notas</label><textarea placeholder="Fondo, profundidad, accesos, normativa…" [value]="notes()" (input)="notes.set($any($event.target).value)"></textarea></div>
        <div class="modal-actions">
          @if (spot().id) { <button type="button" class="btn btn-danger" (click)="remove()">Eliminar</button> }
          <button type="button" class="btn btn-ghost" (click)="closed.emit()">Cancelar</button>
          <button class="btn btn-primary">Guardar</button>
        </div>
      </form>
    </app-modal>`
})
export class SpotEditor {
  readonly spot = input.required<SpotDraft>();
  readonly closed = output<void>();
  readonly saved = output<Spot | null>();
  private store = inject(StoreService);
  private ui = inject(UiService);
  protected types = SPOT_TYPES;
  protected name = signal('');
  protected type = signal('Escollera');
  protected coords = signal('');
  protected notes = signal('');

  ngOnInit() {
    const s = this.spot();
    this.name.set(s.name || ''); this.type.set(s.type || 'Escollera'); this.notes.set(s.notes || '');
    this.coords.set(`${s.lat.toFixed(5)}, ${s.lng.toFixed(5)}`);
  }

  save() {
    const [lat, lng] = this.coords().split(',').map(x => parseFloat(x));
    if (isNaN(lat) || isNaN(lng)) { this.ui.toast('Coordenadas no válidas', 'err'); return; }
    if (!this.name().trim()) { this.ui.toast('Ponle un nombre al spot', 'err'); return; }
    const s = this.store.saveSpot({ ...this.spot(), name: this.name().trim(), type: this.type(), notes: this.notes().trim(), lat, lng } as Spot);
    this.ui.toast('Spot guardado ⭐', 'ok');
    this.saved.emit(s);
  }
  async remove() {
    if (!(await this.ui.confirm(`¿Eliminar el spot "${this.spot().name}"? Las sesiones se conservan.`, { ok: 'Eliminar', danger: true }))) return;
    this.store.deleteSpot(this.spot().id!);
    this.saved.emit(null);
  }
}
