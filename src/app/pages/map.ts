/* Mapa: spots, capturas, zonas calientes, spots populares y cartas náuticas */
import { Component, ElementRef, OnDestroy, afterNextRender, effect, inject, input, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import * as L from 'leaflet';
import { PUBLIC_SPOTS } from '../data/species';
import { AuthService } from '../core/auth.service';
import { buildForecast, fmtWindow } from '../core/forecast';
import { InsightsService } from '../core/insights.service';
import { PhotoService } from '../core/photo.service';
import { StoreService, totalCatches } from '../core/store.service';
import { UiService } from '../core/ui.service';
import { cssVar, dayName, fmtDate, geolocate, level, levelText, round, weather } from '../core/utils';
import { WeatherService } from '../core/weather.service';
import { SpotDraft, SpotEditor } from '../shared/spot-editor';
import { Icon } from '../shared/ui';

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
export const pinIcon = (cls: string, txt: string) =>
  L.divIcon({ className: '', html: `<div class="pin ${cls}"><span>${txt}</span></div>`, iconSize: [34, 34], iconAnchor: [17, 34], popupAnchor: [0, -30] });

@Component({
  selector: 'app-map',
  imports: [Icon, SpotEditor],
  template: `
    <div class="page-head">
      <div><h1>Mapa de pesca</h1><p>Toca el mapa para ver la previsión de un punto o guardarlo como spot.</p></div>
      <div class="row"><button class="btn btn-ghost" (click)="locate()"><app-icon name="target" [size]="16" /> Mi ubicación</button></div>
    </div>
    <div class="map-page">
      <div #mapEl id="map"></div>
      <div class="map-hint">📍 {{ store.spots().length }} spots · 🎣 {{ withCatches }} sesiones con capturas</div>
    </div>
    @if (editing(); as sp) { <app-spot-editor [spot]="sp" (closed)="editing.set(null)" (saved)="editing.set(null); map?.closePopup()" /> }`
})
export class MapPage implements OnDestroy {
  readonly lat = input<string>();
  readonly lng = input<string>();
  protected store = inject(StoreService);
  private auth = inject(AuthService);
  private ui = inject(UiService);
  private photos = inject(PhotoService);
  private weather = inject(WeatherService);
  private insights = inject(InsightsService);
  private router = inject(Router);
  private el = viewChild.required<ElementRef<HTMLDivElement>>('mapEl');
  protected map: L.Map | null = null;
  protected editing = signal<SpotDraft | null>(null);
  protected withCatches = this.store.data().sessions.filter(s => totalCatches(s)).length;
  private gSpots = L.layerGroup();
  private gHeat = L.layerGroup();

  constructor() {
    afterNextRender(() => this.init());
    // Redibuja los spots cuando cambian (al guardar/editar/borrar)
    effect(() => { this.store.spots(); if (this.map) this.drawSpots(); });
  }

  private init() {
    const loc = this.store.activeLoc();
    const q = this.lat() && this.lng() ? ([+this.lat()!, +this.lng()!] as [number, number]) : null;
    const map = (this.map = L.map(this.el().nativeElement).setView(q || [loc.lat, loc.lng], q ? 15 : 12));
    const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
    const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Imágenes © Esri' });
    const sea = L.tileLayer('https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenSeaMap' });
    const gCatches = L.layerGroup().addTo(map), gPublic = L.layerGroup().addTo(map);
    this.gSpots.addTo(map); this.gHeat.addTo(map);
    L.control.layers({ Mapa: osm, Satélite: sat }, { 'Mis spots': this.gSpots, Capturas: gCatches, 'Zonas calientes': this.gHeat, 'Spots populares': gPublic, 'Cartas náuticas (OpenSeaMap)': sea }).addTo(map);

    L.marker([loc.lat, loc.lng], { icon: pinIcon('active-loc', '🎯'), zIndexOffset: 500 }).addTo(map)
      .bindPopup(`<div class="pop"><h4>${esc(loc.name)}</h4><span class="muted small">Ubicación de la previsión</span></div>`);

    this.drawSpots();

    for (const s of this.store.data().sessions) {
      if (s.lat == null || s.lng == null || !totalCatches(s)) continue;
      let h = 0; for (const ch of s.id) h = (h * 31 + ch.charCodeAt(0)) | 0;
      const jl = ((Math.abs(h) % 100) / 100 - 0.5) * 0.0012, jg = ((Math.abs(h >> 8) % 100) / 100 - 0.5) * 0.0012;
      const photo = s.catches.find(c => c.photo)?.photo || s.photos[0];
      const m = L.marker([s.lat + jl, s.lng + jg], { icon: pinIcon('catch', '🐟') }).addTo(gCatches);
      m.bindPopup(`<div class="pop"><h4>${fmtDate(s.date)}</h4><div class="small">${s.catches.map(c => `${esc(c.species)}${c.count > 1 ? ' ×' + c.count : ''}${c.length ? ' · ' + c.length + ' cm' : ''}`).join('<br>')}</div>
        ${photo ? `<img data-pop-photo="${photo}" alt="">` : ''}<div class="btns"><button class="btn btn-sm btn-primary" data-act="session" data-id="${s.id}">Ver sesión</button></div></div>`);
    }

    for (const p of PUBLIC_SPOTS) {
      L.marker([p.lat, p.lng], { icon: pinIcon('public', '📌') }).addTo(gPublic).bindPopup(`<div class="pop"><h4>${esc(p.name)}</h4>
        <div class="muted small">${p.type} · ubicación aproximada</div><p class="small" style="margin:6px 0 0">${esc(p.note)}</p>
        <div class="btns"><button class="btn btn-primary btn-sm" data-act="fc" data-lat="${p.lat}" data-lng="${p.lng}" data-name="${esc(p.name)}">Previsión</button>
        <button class="btn btn-sm" data-act="save" data-lat="${p.lat}" data-lng="${p.lng}" data-name="${esc(p.name)}" data-type="${p.type}">Guardar</button></div></div>`);
    }

    map.on('click', e => this.pointPopup(e.latlng));
    // Leaflet no propaga los clics de los popups: enlazamos sus botones al abrirse
    map.on('popupopen', e => {
      const root = e.popup.getElement()!;
      root.querySelectorAll<HTMLElement>('[data-act]').forEach(b => (b.onclick = ev => { ev.preventDefault(); this.act(b.dataset); }));
      const img = root.querySelector<HTMLImageElement>('[data-pop-photo]');
      if (img) this.photos.get(img.dataset['popPhoto']!).then(src => src && (img.src = src));
    });
    setTimeout(() => map.invalidateSize(), 100);
  }

  private drawSpots() {
    this.gSpots.clearLayers(); this.gHeat.clearLayers();
    const sessions = this.store.data().sessions;
    const totals = new Map(this.store.spots().map(sp => [sp.id, sessions.filter(s => s.spotId === sp.id)]));
    const maxC = Math.max(1, ...[...totals.values()].map(ss => ss.reduce((a, s) => a + totalCatches(s), 0)));
    for (const sp of this.store.spots()) {
      const ss = totals.get(sp.id)!, total = ss.reduce((a, s) => a + totalCatches(s), 0);
      const top = Object.entries(ss.flatMap(s => s.catches).reduce<Record<string, number>>((a, c) => ((a[c.species] = (a[c.species] || 0) + (+c.count || 1)), a), {})).sort((a, b) => b[1] - a[1]).slice(0, 3);
      L.marker([sp.lat, sp.lng], { icon: pinIcon('spot', '⭐'), zIndexOffset: 400 }).addTo(this.gSpots).bindPopup(`<div class="pop">
        <h4>${esc(sp.name)}</h4><div class="muted small">${esc(sp.type)} · ${ss.length} sesiones · ${total} capturas</div>
        ${top.length ? `<div class="small" style="margin-top:4px">${top.map(([n, c]) => `${esc(n)} (${c})`).join(', ')}</div>` : ''}
        ${sp.notes ? `<p class="small" style="margin:6px 0 0">${esc(sp.notes)}</p>` : ''}
        <div class="btns"><button class="btn btn-primary btn-sm" data-act="fc" data-lat="${sp.lat}" data-lng="${sp.lng}" data-name="${esc(sp.name)}" data-id="${sp.id}">Previsión</button>
        <button class="btn btn-sm" data-act="new" data-id="${sp.id}">+ Sesión</button>
        <button class="btn btn-ghost btn-sm" data-act="edit" data-id="${sp.id}">Editar</button></div></div>`);
      if (total) L.circle([sp.lat, sp.lng], { radius: 120 + (380 * total) / maxC, color: cssVar('--accent'), weight: 1, fillOpacity: 0.12 + (0.3 * total) / maxC }).addTo(this.gHeat);
    }
  }

  private pointPopup(ll: L.LatLng) {
    const { lat, lng } = ll;
    const pop = L.popup().setLatLng(ll).setContent(`<div class="pop"><h4>Punto seleccionado</h4><div class="muted small">${lat.toFixed(4)}, ${lng.toFixed(4)}</div>
      <div class="small" data-score style="margin-top:6px"><span class="spinner" style="width:14px;height:14px"></span> Calculando índice…</div>
      <div class="btns"><button class="btn btn-primary btn-sm" data-act="fc" data-lat="${lat}" data-lng="${lng}" data-name="Punto del mapa">Previsión aquí</button>
      <button class="btn btn-sm" data-act="save" data-lat="${lat}" data-lng="${lng}">Guardar spot</button>
      <button class="btn btn-sm btn-ghost" data-act="newpt" data-lat="${lat}" data-lng="${lng}">+ Sesión</button></div></div>`).openOn(this.map!);
    this.weather.forecast({ name: '', lat, lng }).then(wx => {
      const f = buildForecast(wx, this.store.settings().targetSpecies, x => this.insights.personalFactor(x));
      const box = pop.getElement()?.querySelector('[data-score]');
      const sc = f.now?.score || 0;
      if (box) box.innerHTML = `Ahora: <span class="score-pill" data-l="${level(sc)}">${Math.round(sc)}</span> ${levelText(sc)} · ${weather(wx.current.code).icon} ${Math.round(wx.current.wind ?? 0)} km/h${wx.current.waves != null ? ` · 🌊 ${round(wx.current.waves, 1)} m` : ''}<br>Mejor: ${f.best ? dayName(f.best.date) + ' ' + fmtWindow(f.best) : '—'}`;
    }).catch(() => { const box = pop.getElement()?.querySelector('[data-score]'); if (box) box.textContent = 'Sin datos meteo'; });
  }

  private act(d: DOMStringMap) {
    if (['save', 'edit'].includes(d['act']!) && !this.auth.isLoggedIn()) {
      this.router.navigate(['/login'], { queryParams: { redirect: '/mapa', motivo: 'guardar tus spots favoritos' } });
      return;
    }
    switch (d['act']) {
      case 'fc': this.store.setActiveLoc({ name: d['name']!, lat: +d['lat']!, lng: +d['lng']!, spotId: d['id'] || null }); this.router.navigateByUrl('/prevision'); break;
      case 'save': this.editing.set({ lat: +d['lat']!, lng: +d['lng']!, name: d['name'] || '', type: d['type'] || 'Escollera' }); break;
      case 'edit': { const sp = this.store.spot(d['id']); if (sp) this.editing.set({ ...sp }); break; }
      case 'new': this.router.navigate(['/nueva'], { queryParams: { spot: d['id'] } }); break;
      case 'newpt': this.router.navigate(['/nueva'], { queryParams: { lat: (+d['lat']!).toFixed(5), lng: (+d['lng']!).toFixed(5) } }); break;
      case 'session': this.router.navigate(['/sesion', d['id']]); break;
    }
  }

  async locate() {
    try {
      const p = await geolocate();
      this.map?.setView([p.lat, p.lng], 15);
      L.circleMarker([p.lat, p.lng], { radius: 8, color: '#fff', weight: 3, fillColor: '#2a78d6', fillOpacity: 1 }).addTo(this.map!).bindPopup('Estás aquí').openPopup();
    } catch { this.ui.toast('No se pudo obtener tu ubicación', 'err'); }
  }

  ngOnDestroy() { this.map?.remove(); }
}
