/* Selector de ubicación de la previsión: GPS, buscador, mis spots y spots populares */
import { Component, inject, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PUBLIC_SPOTS } from '../data/species';
import { Loc } from '../core/models';
import { StoreService } from '../core/store.service';
import { UiService } from '../core/ui.service';
import { geolocate } from '../core/utils';
import { WeatherService } from '../core/weather.service';
import { Icon, Modal } from '../shared/ui';

@Component({
  selector: 'app-location-picker',
  imports: [Modal, Icon, RouterLink],
  template: `
    <app-modal title="📍 Ubicación de la previsión" (closed)="closed.emit()">
      <button class="btn btn-primary" style="width:100%" (click)="gps()"><app-icon name="target" /> Usar mi ubicación actual</button>
      <div class="field mt">
        <label for="pl-q">Buscar lugar</label>
        <input id="pl-q" placeholder="Ej. Altea, Calpe, Torrevieja…" (input)="search($any($event.target).value)">
      </div>
      @if (searching()) { <div class="loading-box"><span class="spinner"></span> Buscando…</div> }
      <div class="pick-list">
        @for (r of results(); track r.name) { <button class="btn btn-ghost btn-sm" (click)="choose(r)">🔎 {{ r.name }}</button> }
      </div>
      @if (store.spots().length) {
        <h3 class="mt">Mis spots</h3>
        <div class="pick-list">@for (s of store.spots(); track s.id) { <button class="btn btn-ghost btn-sm" (click)="choose({ name: s.name, lat: s.lat, lng: s.lng, spotId: s.id })">⭐ {{ s.name }}</button> }</div>
      }
      <h3 class="mt">Spots populares</h3>
      <div class="pick-list">@for (s of publicSpots; track s.name) { <button class="btn btn-ghost btn-sm" (click)="choose(s)">📌 {{ s.name }}</button> }</div>
      <div class="modal-actions"><a class="btn" routerLink="/mapa" (click)="closed.emit()"><app-icon name="map" /> Elegir en el mapa</a></div>
    </app-modal>`
})
export class LocationPicker {
  readonly closed = output<void>();
  protected store = inject(StoreService);
  private ui = inject(UiService);
  private wx = inject(WeatherService);
  protected publicSpots = PUBLIC_SPOTS;
  protected results = signal<Loc[]>([]);
  protected searching = signal(false);
  private timer: ReturnType<typeof setTimeout> | undefined;

  choose(l: Loc) {
    this.store.setActiveLoc(l);
    this.ui.toast('Ubicación: ' + l.name);
    this.closed.emit();
  }
  async gps() {
    try { this.choose({ name: 'Mi ubicación', ...(await geolocate()) }); }
    catch { this.ui.toast('No se pudo obtener tu ubicación', 'err'); }
  }
  search(q: string) {
    clearTimeout(this.timer);
    if (q.trim().length < 3) { this.results.set([]); return; }
    this.timer = setTimeout(async () => {
      this.searching.set(true);
      try { this.results.set(await this.wx.geocode(q.trim())); }
      catch { this.ui.toast('Sin conexión', 'err'); }
      finally { this.searching.set(false); }
    }, 400);
  }
}
