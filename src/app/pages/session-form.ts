/* Nueva sesión / editar sesión */
import { Component, ElementRef, OnDestroy, OnInit, afterNextRender, computed, inject, input, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import * as L from 'leaflet';
import { MODALITIES, SPECIES } from '../data/species';
import { findSpecies } from '../core/art';
import { PressureTrend, Session, SessionWeather } from '../core/models';
import { PhotoService } from '../core/photo.service';
import { moon } from '../core/solunar';
import { StoreService } from '../core/store.service';
import { UiService } from '../core/ui.service';
import { DIRS, geolocate, isoDate, num, pad, parseDate, resizeImage, trendLabel, uid, weather, windDir } from '../core/utils';
import { WeatherService } from '../core/weather.service';
import { Icon, PhotoDirective } from '../shared/ui';
import { pinIcon } from './map';

interface CatchDraft { id: string; species: string; count: number; length: string; weight: string; released: boolean; lure: string; photo: string | null; }
const WX_KEYS = ['temp', 'wind', 'windDir', 'gust', 'pressure', 'trend', 'waves', 'waterTemp', 'code', 'cloud', 'precip'] as const;
type WxKey = (typeof WX_KEYS)[number];
interface Draft {
  date: string; start: string; end: string; spotId: string; spotName: string; saveSpot: boolean;
  lat: number | null; lng: number | null; modality: string;
  gear: { rod: string; reel: string; line: string; leader: string; lure: string; bait: string };
  wx: Record<WxKey, string>; wxBase: SessionWeather;
  catches: CatchDraft[]; photos: string[]; notes: string; rating: number;
}
const SKY: [number, string][] = [[0, 'Despejado'], [2, 'Parcialmente nuboso'], [3, 'Nublado'], [45, 'Niebla'], [61, 'Lluvia débil'], [63, 'Lluvia'], [80, 'Chubascos'], [95, 'Tormenta']];
const s = (v: unknown) => (v == null ? '' : String(v));

@Component({
  selector: 'app-session-form',
  imports: [RouterLink, Icon, PhotoDirective],
  template: `
    @if (d(); as d) {
      <div class="page-head">
        <div><a [routerLink]="backLink()" class="small"><app-icon name="back" [size]="14" /> Volver</a><h1>{{ editing() ? 'Editar sesión' : 'Nueva sesión de pesca' }}</h1></div>
      </div>
      <datalist id="dl-sp">@for (x of speciesNames(); track x) { <option [value]="x"></option> }</datalist>
      <datalist id="dl-lure">@for (x of lureNames(); track x) { <option [value]="x"></option> }</datalist>
      <datalist id="dl-rod">@for (x of gearNames('Caña', 'rod'); track x) { <option [value]="x"></option> }</datalist>
      <datalist id="dl-reel">@for (x of gearNames('Carrete', 'reel'); track x) { <option [value]="x"></option> }</datalist>
      <datalist id="dl-line">@for (x of gearNames('Línea', 'line'); track x) { <option [value]="x"></option> }</datalist>
      <datalist id="dl-bait">@for (x of gearNames('Cebo', 'bait'); track x) { <option [value]="x"></option> }</datalist>

      <form (submit)="$event.preventDefault(); save()" novalidate>
        <div class="layout-2">
          <div>
            <div class="card form-section">
              <h3><span class="step">1</span> ¿Cuándo y dónde?</h3>
              <div class="grid-3">
                <div class="field"><label>Fecha</label><input type="date" required [value]="d.date" (change)="patch({ date: val($event) })"></div>
                <div class="field"><label>Inicio</label><input type="time" [value]="d.start" (change)="patch({ start: val($event) })"></div>
                <div class="field"><label>Fin</label><input type="time" [value]="d.end" (change)="patch({ end: val($event) })"></div>
              </div>
              <div class="field"><label>Spot</label>
                <select (change)="pickSpot(val($event))">
                  <option value="" [selected]="!d.spotId">📍 Otro punto (tócalo en el mapa)</option>
                  @for (sp of store.spots(); track sp.id) { <option [value]="sp.id" [selected]="sp.id === d.spotId">⭐ {{ sp.name }}</option> }
                </select>
              </div>
              @if (!d.spotId) {
                <div class="grid-2">
                  <div class="field"><label>Nombre del lugar</label><input [value]="d.spotName" (input)="patch({ spotName: val($event) })" placeholder="Ej. Rocas del faro"></div>
                  <div class="field" style="align-self:end"><label class="check"><input type="checkbox" [checked]="d.saveSpot" (change)="patch({ saveSpot: checked($event) })"> Guardar como spot ⭐</label></div>
                </div>
                <div class="muted small">{{ d.lat != null ? 'Coordenadas: ' + d.lat.toFixed(4) + ', ' + d.lng!.toFixed(4) : 'Toca el mapa para marcar dónde pescaste' }}</div>
              }
              <div class="mini-map" #mini></div>
              <div class="row mt"><button type="button" class="btn btn-ghost btn-sm" (click)="gps()"><app-icon name="target" [size]="14" /> Usar mi ubicación</button></div>
            </div>

            <div class="card form-section">
              <h3><span class="step">2</span> Capturas</h3>
              @for (c of d.catches; track c.id; let i = $index) {
                <div class="catch-edit">
                  <button type="button" class="btn btn-icon btn-ghost remove" title="Quitar captura" (click)="removeCatch(i)"><app-icon name="x" [size]="16" /></button>
                  <div class="grid-2" style="padding-right:36px">
                    <div class="field" style="margin:0"><label>Especie</label><input list="dl-sp" [value]="c.species" (input)="updCatch(i, { species: val($event) })" placeholder="Ej. Calamar"></div>
                    <div class="field" style="margin:0"><label>Señuelo / cebo</label><input list="dl-lure" [value]="c.lure" (input)="updCatch(i, { lure: val($event) })"></div>
                  </div>
                  <div class="grid-4">
                    <div class="field" style="margin:0"><label>Cantidad</label><input type="number" min="1" [value]="c.count" (input)="updCatch(i, { count: +val($event) || 1 })"></div>
                    <div class="field" style="margin:0"><label>Talla (cm)</label><input inputmode="decimal" [value]="c.length" (input)="updCatch(i, { length: val($event) })"></div>
                    <div class="field" style="margin:0"><label>Peso (kg)</label><input inputmode="decimal" [value]="c.weight" (input)="updCatch(i, { weight: val($event) })"></div>
                    <div class="field" style="margin:0;align-self:end"><label class="check"><input type="checkbox" [checked]="c.released" (change)="updCatch(i, { released: checked($event) })"> Suelta</label></div>
                  </div>
                  <div class="row" style="margin-top:8px">
                    <label class="photo-drop"><app-icon name="camera" [size]="16" /> {{ c.photo ? 'Cambiar foto' : 'Foto' }}<input type="file" accept="image/*" (change)="catchPhoto(i, $event)"></label>
                    @if (c.photo) {
                      <div class="photo-prev" style="margin:0"><div class="ph" style="width:56px;height:56px"><img [appPhoto]="src(c.photo)" alt=""><button type="button" (click)="dropCatchPhoto(i)">×</button></div></div>
                    }
                    <span class="small muted">{{ sizeHint(c) }}</span>
                  </div>
                </div>
              }
              <div class="row">
                <button type="button" class="btn btn-accent btn-sm" (click)="addCatch()"><app-icon name="plus" [size]="16" /> Añadir captura</button>
                @if (!d.catches.length) { <span class="muted small">Sin capturas = sesión de bolo (también cuenta para aprender 😉)</span> }
              </div>
            </div>

            <div class="card form-section">
              <h3><span class="step">3</span> Condiciones meteorológicas</h3>
              <div class="row" style="margin-bottom:12px">
                <button type="button" class="btn btn-primary btn-sm" (click)="autoWeather()" [disabled]="wxLoading()">⚡ Obtener automáticamente</button>
                <span class="muted small">@if (wxLoading()) { <span class="spinner" style="width:14px;height:14px"></span> Consultando… } @else { {{ wxMsg() }} }</span>
              </div>
              <div class="grid-4">
                <div class="field"><label>Temp. aire (ºC)</label><input inputmode="decimal" [value]="d.wx.temp" (input)="wx('temp', val($event))"></div>
                <div class="field"><label>Viento (km/h)</label><input inputmode="decimal" [value]="d.wx.wind" (input)="wx('wind', val($event))"></div>
                <div class="field"><label>Dirección</label><select (change)="wx('windDir', val($event))"><option value="">—</option>@for (x of dirs; track x[0]) { <option [value]="x[1]" [selected]="d.wx.windDir !== '' && dirName(+d.wx.windDir) === x[0]">{{ x[0] }}</option> }</select></div>
                <div class="field"><label>Rachas (km/h)</label><input inputmode="decimal" [value]="d.wx.gust" (input)="wx('gust', val($event))"></div>
                <div class="field"><label>Presión (hPa)</label><input inputmode="decimal" [value]="d.wx.pressure" (input)="wx('pressure', val($event))"></div>
                <div class="field"><label>Tendencia</label><select (change)="wx('trend', val($event))"><option value="">—</option>@for (t of trends; track t) { <option [selected]="d.wx.trend === t">{{ t }}</option> }</select></div>
                <div class="field"><label>Oleaje (m)</label><input inputmode="decimal" [value]="d.wx.waves" (input)="wx('waves', val($event))"></div>
                <div class="field"><label>Temp. agua (ºC)</label><input inputmode="decimal" [value]="d.wx.waterTemp" (input)="wx('waterTemp', val($event))"></div>
                <div class="field"><label>Cielo</label><select (change)="wx('code', val($event))"><option value="">—</option>@for (x of sky; track x[0]) { <option [value]="x[0]" [selected]="d.wx.code !== '' && skyFor(+d.wx.code) === x[0]">{{ icon(x[0]) }} {{ x[1] }}</option> }</select></div>
                <div class="field"><label>Nubes (%)</label><input inputmode="numeric" [value]="d.wx.cloud" (input)="wx('cloud', val($event))"></div>
                <div class="field"><label>Lluvia (mm)</label><input inputmode="decimal" [value]="d.wx.precip" (input)="wx('precip', val($event))"></div>
                <div class="field"><label>Luna</label><input disabled [value]="moonText()"></div>
              </div>
            </div>
          </div>

          <div>
            <div class="card form-section">
              <h3><span class="step">4</span> Modalidad y material</h3>
              <div class="field"><label>Modalidad</label>
                <div class="chips">@for (m of modalities; track m) { <button type="button" class="chip" [class.active]="m === d.modality" (click)="pickModality(m)">{{ m }}</button> }</div></div>
              <div class="field"><label>Caña</label><input list="dl-rod" [value]="d.gear.rod" (input)="gear('rod', val($event))"></div>
              <div class="field"><label>Carrete</label><input list="dl-reel" [value]="d.gear.reel" (input)="gear('reel', val($event))"></div>
              <div class="grid-2">
                <div class="field"><label>Línea madre</label><input list="dl-line" [value]="d.gear.line" (input)="gear('line', val($event))"></div>
                <div class="field"><label>Bajo</label><input list="dl-line" [value]="d.gear.leader" (input)="gear('leader', val($event))"></div>
              </div>
              <div class="field"><label>Señuelo principal</label><input list="dl-lure" [value]="d.gear.lure" (input)="gear('lure', val($event))"></div>
              <div class="field"><label>Cebo</label><input list="dl-bait" [value]="d.gear.bait" (input)="gear('bait', val($event))"></div>
              <a routerLink="/equipo" class="small">Gestionar mi equipo →</a>
            </div>
            <div class="card form-section">
              <h3><span class="step">5</span> Fotos, notas y valoración</h3>
              <label class="photo-drop"><app-icon name="camera" [size]="18" /> Añadir fotos de la jornada<input type="file" accept="image/*" multiple (change)="addPhotos($event)"></label>
              <div class="photo-prev">@for (p of d.photos; track p) { <div class="ph"><img [appPhoto]="src(p)" alt=""><button type="button" title="Quitar" (click)="removePhoto(p)">×</button></div> }</div>
              <div class="field mt"><label>Notas</label><textarea placeholder="Agua, pasto, picadas, lo que funcionó…" [value]="d.notes" (input)="patch({ notes: val($event) })"></textarea></div>
              <div class="field"><label>Valoración de la jornada</label>
                <div class="rating-input">@for (n of [1,2,3,4,5]; track n) { <button type="button" [class.on]="n <= d.rating" (click)="patch({ rating: n })" [attr.aria-label]="n + ' estrellas'">★</button> }</div></div>
            </div>
          </div>
        </div>
        <div class="sticky-actions">
          <a class="btn btn-ghost" [routerLink]="backLink()">Cancelar</a>
          <button class="btn btn-primary" type="submit" [disabled]="saving()">💾 Guardar sesión</button>
        </div>
      </form>
    } @else {
      <div class="card empty"><p>Sesión no encontrada.</p><a class="btn" routerLink="/diario">Volver al diario</a></div>
    }`
})
export class SessionFormPage implements OnInit, OnDestroy {
  readonly id = input<string>();
  readonly spot = input<string>();
  readonly lat = input<string>();
  readonly lng = input<string>();

  protected store = inject(StoreService);
  private ui = inject(UiService);
  private photos = inject(PhotoService);
  private weather = inject(WeatherService);
  private router = inject(Router);
  private mini = viewChild<ElementRef<HTMLDivElement>>('mini');
  private map: L.Map | null = null;
  private marker: L.Marker | null = null;

  protected modalities = MODALITIES;
  protected dirs = DIRS;
  protected sky = SKY;
  protected trends: PressureTrend[] = ['bajando', 'estable', 'subiendo'];
  protected dirName = windDir;
  protected icon = (c: number) => weather(c).icon;
  protected skyFor = (code: number) => [...SKY].reverse().find(([c]) => code >= c)?.[0];

  protected d = signal<Draft | null>(null);
  protected editing = signal<Session | null>(null);
  protected saving = signal(false);
  protected wxLoading = signal(false);
  protected wxMsg = signal('Rellena viento, presión, oleaje y temperatura del agua según fecha, hora y lugar.');
  private newPhotos = signal<Record<string, string>>({});
  private removed: string[] = [];

  protected backLink = computed(() => (this.editing() ? ['/sesion', this.editing()!.id] : ['/diario']));
  protected moonText = computed(() => { const d = this.d(); if (!d) return ''; const m = moon(parseDate(d.date || isoDate(), d.start || '12:00')); return `${m.emoji} ${m.name} (${m.illum}%)`; });
  protected speciesNames = computed(() => [...new Set([...SPECIES.map(x => x.name), ...this.store.data().sessions.flatMap(x => x.catches.map(c => c.species))])]);
  protected lureNames = computed(() => [...new Set([...this.store.gear().filter(g => g.cat === 'Señuelo' || g.cat === 'Cebo').map(g => g.name), ...this.store.data().sessions.flatMap(x => x.catches.map(c => c.lure)).filter(Boolean)])]);

  constructor() { afterNextRender(() => this.initMap()); }

  ngOnInit() {
    const ed = this.id() ? this.store.session(this.id()) : undefined;
    if (this.id() && !ed) return;
    this.editing.set(ed ?? null);
    const now = new Date();
    const loc = this.store.activeLoc();
    const base: Draft = {
      date: isoDate(now), start: `${pad(Math.max(0, now.getHours() - 2))}:00`, end: `${pad(now.getHours())}:00`,
      spotId: '', spotName: '', saveSpot: false, lat: null, lng: null, modality: '',
      gear: { rod: '', reel: '', line: '', leader: '', lure: '', bait: '' },
      wx: Object.fromEntries(WX_KEYS.map(k => [k, ''])) as Record<WxKey, string>, wxBase: {},
      catches: [], photos: [], notes: '', rating: 3
    };
    if (ed) {
      Object.assign(base, {
        date: ed.date, start: ed.start, end: ed.end, spotId: ed.spotId || '', spotName: ed.spotId ? '' : ed.spotName, lat: ed.lat, lng: ed.lng,
        modality: ed.modality, gear: { ...base.gear, ...ed.gear }, wxBase: { ...ed.weather },
        wx: Object.fromEntries(WX_KEYS.map(k => [k, s(ed.weather?.[k])])),
        catches: ed.catches.map(c => ({ ...c, length: s(c.length), weight: s(c.weight) })), photos: [...ed.photos], notes: ed.notes, rating: ed.rating
      });
    } else {
      const sp = this.store.spot(this.spot()) || this.store.spot(loc.spotId);
      if (sp) Object.assign(base, { spotId: sp.id, lat: sp.lat, lng: sp.lng });
      else if (this.lat() && this.lng()) Object.assign(base, { lat: +this.lat()!, lng: +this.lng()!, spotName: 'Punto del mapa' });
      else if (!this.store.spots().length) Object.assign(base, { lat: loc.lat, lng: loc.lng, spotName: loc.name });
    }
    this.d.set(base);
  }

  private initMap() {
    const el = this.mini()?.nativeElement, d = this.d();
    if (!el || !d) return;
    const loc = this.store.activeLoc();
    this.map = L.map(el, { attributionControl: false }).setView(d.lat != null ? [d.lat, d.lng!] : [loc.lat, loc.lng], d.lat != null ? 14 : 11);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(this.map);
    if (d.lat != null) this.setMarker(d.lat, d.lng!);
    this.map.on('click', e => this.setPoint(e.latlng.lat, e.latlng.lng));
    setTimeout(() => this.map?.invalidateSize(), 150);
  }
  private setMarker(lat: number, lng: number) {
    if (!this.map) return;
    if (this.marker) this.marker.setLatLng([lat, lng]);
    else this.marker = L.marker([lat, lng], { icon: pinIcon('catch', '🎣') }).addTo(this.map);
  }
  private setPoint(lat: number, lng: number, spotId = '') {
    this.patch({ lat, lng, spotId });
    this.setMarker(lat, lng);
  }

  /* ---- helpers de edición ---- */
  protected val = (e: Event) => (e.target as HTMLInputElement).value;
  protected checked = (e: Event) => (e.target as HTMLInputElement).checked;
  patch(p: Partial<Draft>) { this.d.update(d => (d ? { ...d, ...p } : d)); }
  gear(k: keyof Draft['gear'], v: string) { this.d.update(d => (d ? { ...d, gear: { ...d.gear, [k]: v } } : d)); }
  wx(k: WxKey, v: string) { this.d.update(d => (d ? { ...d, wx: { ...d.wx, [k]: v } } : d)); }
  updCatch(i: number, p: Partial<CatchDraft>) { this.d.update(d => (d ? { ...d, catches: d.catches.map((c, j) => (j === i ? { ...c, ...p } : c)) } : d)); }
  gearNames(cat: string, key: keyof Draft['gear']) {
    return [...new Set([...this.store.gear().filter(g => g.cat === cat).map(g => g.name), ...this.store.data().sessions.map(x => x.gear?.[key]).filter((x): x is string => !!x)])];
  }
  protected src = (id: string) => this.newPhotos()[id] ?? id;

  pickSpot(id: string) {
    const sp = this.store.spot(id);
    if (sp) { this.setPoint(sp.lat, sp.lng, sp.id); this.map?.setView([sp.lat, sp.lng], 14); }
    else this.patch({ spotId: '' });
  }
  async gps() {
    try { const p = await geolocate(); this.setPoint(p.lat, p.lng); this.map?.setView([p.lat, p.lng], 15); }
    catch { this.ui.toast('No se pudo obtener tu ubicación', 'err'); }
  }
  pickModality(m: string) {
    const d = this.d()!;
    const next = d.modality === m ? '' : m;
    this.patch({ modality: next });
    if (next && !this.editing()) {
      const last = this.store.sessions().find(x => x.modality === next && x.gear);
      if (last) for (const k of ['rod', 'reel', 'line', 'leader', 'lure', 'bait'] as const) if (!this.d()!.gear[k] && last.gear[k]) this.gear(k, last.gear[k]!);
    }
  }

  /* ---- capturas ---- */
  addCatch() {
    const d = this.d()!, last = d.catches[d.catches.length - 1];
    this.patch({ catches: [...d.catches, { id: uid(), species: last?.species || '', count: 1, length: '', weight: '', released: false, lure: d.gear.lure || last?.lure || '', photo: null }] });
  }
  removeCatch(i: number) {
    const c = this.d()!.catches[i];
    if (c.photo) this.dropPhoto(c.photo);
    this.patch({ catches: this.d()!.catches.filter((_, j) => j !== i) });
  }
  sizeHint(c: CatchDraft) {
    const sp = findSpecies(c.species);
    if (!sp) return '';
    if (sp.minSize) return num(c.length) != null && num(c.length)! < sp.minSize ? `⚠️ Por debajo de la talla mínima orientativa (${sp.minSize} cm)` : `Talla mínima orientativa: ${sp.minSize} cm`;
    return sp.minSizeNote || '';
  }

  /* ---- fotos ---- */
  private dropPhoto(id: string) {
    if (this.newPhotos()[id]) this.newPhotos.update(p => { const n = { ...p }; delete n[id]; return n; });
    else this.removed.push(id);
  }
  private async readPhoto(file: File) {
    const id = 'ph-' + uid();
    const data = await resizeImage(file);
    this.newPhotos.update(p => ({ ...p, [id]: data }));
    return id;
  }
  async catchPhoto(i: number, e: Event) {
    const input = e.target as HTMLInputElement, file = input.files?.[0];
    if (!file) return;
    try {
      const old = this.d()!.catches[i].photo;
      if (old) this.dropPhoto(old);
      this.updCatch(i, { photo: await this.readPhoto(file) });
    } catch { this.ui.toast('No se pudo leer la imagen', 'err'); }
    input.value = '';
  }
  dropCatchPhoto(i: number) { const c = this.d()!.catches[i]; if (c.photo) this.dropPhoto(c.photo); this.updCatch(i, { photo: null }); }
  async addPhotos(e: Event) {
    const input = e.target as HTMLInputElement;
    for (const f of Array.from(input.files || [])) {
      try { const id = await this.readPhoto(f); this.patch({ photos: [...this.d()!.photos, id] }); }
      catch { this.ui.toast('No se pudo leer una imagen', 'err'); }
    }
    input.value = '';
  }
  removePhoto(id: string) { this.dropPhoto(id); this.patch({ photos: this.d()!.photos.filter(p => p !== id) }); }

  /* ---- meteo automática ---- */
  async autoWeather() {
    const d = this.d()!, loc = this.store.activeLoc();
    this.wxLoading.set(true);
    try {
      const r = await this.weather.at(d.lat ?? loc.lat, d.lng ?? loc.lng, d.date, d.start || '12:00');
      const dirDeg = r.windDir != null ? DIRS.find(([n]) => n === windDir(r.windDir))![1] : '';
      this.patch({
        wxBase: r,
        wx: { temp: s(r.temp), wind: s(r.wind), windDir: s(dirDeg), gust: s(r.gust), pressure: s(r.pressure), trend: s(r.trend), waves: s(r.waves), waterTemp: s(r.waterTemp), code: s(this.skyFor(r.code ?? 0)), cloud: s(r.cloud), precip: s(r.precip) }
      });
      this.wxMsg.set(`✅ ${weather(r.code).icon} ${weather(r.code).text} · presión ${trendLabel(r.pTrend).toLowerCase()}${r.waves == null ? ' · sin datos de mar para este punto' : ''}`);
    } catch (err) {
      this.wxMsg.set('❌ ' + ((err as Error).message || 'No se pudieron obtener los datos'));
    } finally { this.wxLoading.set(false); }
  }

  /* ---- guardar ---- */
  async save() {
    const d = this.d()!;
    if (!d.date) { this.ui.toast('Indica la fecha', 'err'); return; }
    this.saving.set(true);
    try {
      const trend = (d.wx.trend || null) as PressureTrend | null;
      const weatherOut: SessionWeather = {
        ...d.wxBase,
        temp: num(d.wx.temp), wind: num(d.wx.wind), windDir: num(d.wx.windDir), gust: num(d.wx.gust), pressure: num(d.wx.pressure),
        trend, waves: num(d.wx.waves), waterTemp: num(d.wx.waterTemp), code: num(d.wx.code), cloud: num(d.wx.cloud), precip: num(d.wx.precip)
      };
      if (trend !== (d.wxBase.trend ?? null)) weatherOut.pTrend = trend === 'bajando' ? -1 : trend === 'subiendo' ? 1 : trend === 'estable' ? 0 : null;

      let spotId: string | null = d.spotId || null;
      let spotName = spotId ? this.store.spot(spotId)!.name : d.spotName.trim() || (d.lat != null ? 'Punto sin nombre' : '');
      if (!spotId && d.saveSpot && d.lat != null) {
        spotId = this.store.saveSpot({ name: spotName || 'Nuevo spot', lat: d.lat, lng: d.lng!, type: 'Escollera', notes: '' }).id;
        spotName = spotName || 'Nuevo spot';
      }
      for (const [id, data] of Object.entries(this.newPhotos())) await this.photos.put(id, data);
      for (const id of this.removed) await this.photos.del(id);
      const ed = this.editing();
      const saved = this.store.saveSession({
        ...(ed || {}),
        date: d.date, start: d.start, end: d.end, spotId, spotName, lat: d.lat, lng: d.lng, modality: d.modality,
        gear: Object.fromEntries(Object.entries(d.gear).map(([k, v]) => [k, v.trim()])),
        weather: weatherOut,
        catches: d.catches.filter(c => c.species.trim()).map(c => ({
          id: c.id, species: c.species.trim(), count: Math.max(1, Math.round(c.count) || 1), length: num(c.length), weight: num(c.weight),
          released: c.released, lure: c.lure.trim(), photo: c.photo
        })),
        photos: d.photos, notes: d.notes.trim(), rating: d.rating
      });
      this.ui.toast(saved.catches.length ? '¡Sesión guardada! 🎣' : 'Sesión guardada. ¡La próxima cae! 💪', 'ok');
      this.router.navigate(['/sesion', saved.id]);
    } catch (err) {
      this.ui.toast('Error al guardar: ' + (err as Error).message, 'err');
      this.saving.set(false);
    }
  }

  ngOnDestroy() { this.map?.remove(); }
}
