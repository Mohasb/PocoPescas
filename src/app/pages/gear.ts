/* Mi equipo: inventario y efectividad del material */
import { Component, computed, inject, signal } from '@angular/core';
import { GearItem } from '../core/models';
import { StoreService } from '../core/store.service';
import { Icon, Modal } from '../shared/ui';

const CATS: [string, string][] = [['Caña', '🎣'], ['Carrete', '⚙️'], ['Línea', '🧵'], ['Señuelo', '🪝'], ['Cebo', '🪱'], ['Otros', '🧰']];

@Component({
  selector: 'app-gear',
  imports: [Icon, Modal],
  template: `
    <div class="page-head">
      <div><h1>Mi equipo</h1><p>Tu material, y qué tal te funciona cada pieza.</p></div>
      <button class="btn btn-accent" (click)="edit({ cat: 'Señuelo', name: '', notes: '' })"><app-icon name="plus" /> Añadir material</button>
    </div>
    @if (star(); as st) {
      <div class="card" style="background:linear-gradient(135deg,var(--primary-soft),var(--surface))">
        <div class="row"><span style="font-size:2.4rem">🏅</span><div><div class="muted small">Tu señuelo/cebo más efectivo</div><h2 style="margin:0">{{ st.name }}</h2><div class="small">{{ st.caught }} capturas en {{ st.sessions }} sesiones</div></div></div>
      </div>
    }
    @if (items().length) {
      <div class="cards mt" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">
        @for (g of grouped(); track g.cat) {
          <div class="card"><h3>{{ g.icon }} {{ g.cat }}{{ g.cat === 'Otros' ? '' : 's' }}</h3>
            <div class="gear-list">
              @for (it of g.items; track it.id) {
                <div class="gear-item"><span class="g-ico">{{ g.icon }}</span>
                  <div class="g-main"><b>{{ it.name }}</b><span class="muted small">{{ it.sessions }} sesiones@if (it.caught) { · {{ it.caught }} capturas }@if (it.notes) { · {{ it.notes }} }</span></div>
                  <button class="btn btn-ghost btn-icon" title="Editar" (click)="edit(it)"><app-icon name="edit" [size]="16" /></button></div>
              }
            </div></div>
        }
      </div>
    } @else {
      <div class="card empty"><div class="big">🎒</div><p>Añade tus cañas, carretes y señuelos para elegirlos rápido al registrar sesiones y saber cuál te funciona mejor.</p></div>
    }

    @if (editing(); as e) {
      <app-modal [title]="e.id ? 'Editar material' : 'Nuevo material'" (closed)="editing.set(null)">
        <form (submit)="$event.preventDefault(); save()">
          <div class="field"><label>Categoría</label><select (change)="upd({ cat: $any($event.target).value })">@for (c of cats; track c[0]) { <option [value]="c[0]" [selected]="c[0] === e.cat">{{ c[1] }} {{ c[0] }}</option> }</select></div>
          <div class="field"><label>Nombre</label><input required [value]="e.name" (input)="upd({ name: $any($event.target).value })" placeholder="Ej. Egi 3.0 naranja"></div>
          <div class="field"><label>Notas</label><input [value]="e.notes" (input)="upd({ notes: $any($event.target).value })" placeholder="Peso, color, acción…"></div>
          <div class="modal-actions">
            @if (e.id) { <button type="button" class="btn btn-danger" (click)="remove(e.id)">Eliminar</button> }
            <button type="button" class="btn btn-ghost" (click)="editing.set(null)">Cancelar</button><button class="btn btn-primary">Guardar</button>
          </div>
        </form>
      </app-modal>
    }`
})
export class GearPage {
  private store = inject(StoreService);
  protected cats = CATS;
  protected editing = signal<(Omit<GearItem, 'id'> & { id?: string }) | null>(null);

  protected items = computed(() => {
    const sessions = this.store.data().sessions;
    return this.store.gear().map(g => {
      const n = g.name.toLowerCase();
      const used = sessions.filter(s => Object.values(s.gear || {}).some(v => (v || '').toLowerCase() === n) || s.catches.some(c => (c.lure || '').toLowerCase() === n));
      const caught = sessions.reduce((a, s) => a + s.catches.filter(c => (c.lure || '').toLowerCase() === n).reduce((x, c) => x + (+c.count || 1), 0), 0);
      return { ...g, sessions: used.length, caught };
    });
  });
  protected grouped = computed(() => CATS.map(([cat, icon]) => ({ cat, icon, items: this.items().filter(i => i.cat === cat) })).filter(g => g.items.length));
  protected star = computed(() => this.items().filter(i => i.cat === 'Señuelo' || i.cat === 'Cebo').sort((a, b) => b.caught - a.caught).find(i => i.caught > 0) ?? null);

  edit(g: Omit<GearItem, 'id'> & { id?: string }) { this.editing.set({ id: g.id, cat: g.cat, name: g.name, notes: g.notes }); }
  upd(p: Partial<GearItem>) { this.editing.update(e => (e ? { ...e, ...p } : e)); }
  save() { const e = this.editing()!; if (!e.name.trim()) return; this.store.saveGear({ ...e, name: e.name.trim(), notes: e.notes.trim() }); this.editing.set(null); }
  remove(id: string) { this.store.deleteGear(id); this.editing.set(null); }
}
