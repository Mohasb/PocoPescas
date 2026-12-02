/* Entrar / Crear cuenta */
import { Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { AVATARS, USERNAME_RE } from '../core/auth/auth-provider';
import { UiService } from '../core/ui.service';
import { Icon } from '../shared/ui';

type Tab = 'login' | 'registro';

@Component({
  selector: 'app-login',
  imports: [Icon, RouterLink],
  template: `
    <div class="login" style="background-image:url(img/hero.svg);background-position:72% center">
      <div class="login-card" [class.shake]="shake()">
        <img class="logo" src="img/logo.svg" alt="POCOPESCAS">
        @if (motivo()) { <div class="callout" style="margin-top:0">🎣 Crea una cuenta gratis (o entra) para <b>{{ motivo() }}</b>.</div> }
        @else { <p class="claim">Registra tus capturas, compite con tus amigos y pesca en el mejor momento.</p> }

        <div class="tabs login-tabs" role="tablist">
          <button type="button" [class.active]="tab() === 'login'" (click)="go('login')">Entrar</button>
          <button type="button" [class.active]="tab() === 'registro'" (click)="go('registro')">Crear cuenta</button>
        </div>

        @if (confirmEmail()) {
          <div class="callout">📧 <b>¡Cuenta creada!</b> Te hemos enviado un email a <b>{{ confirmEmail() }}</b>. Confírmalo y vuelve para entrar.</div>
          <button class="btn btn-primary" type="button" (click)="confirmEmail.set(''); go('login')">Ir a entrar</button>
        } @else if (tab() === 'login') {
          <form (submit)="$event.preventDefault(); login()" autocomplete="on">
            <div class="field"><label for="lu">{{ auth.needsEmail ? 'Email' : 'Usuario' }}</label>
              <input id="lu" type="text" autocapitalize="off" [attr.inputmode]="auth.needsEmail ? 'email' : null" [attr.autocomplete]="auth.needsEmail ? 'email' : 'username'" required
                [value]="id()" (input)="id.set(val($event))" [placeholder]="auth.needsEmail ? 'tu@email.com' : 'tu usuario'"></div>
            <div class="field"><label for="lp">Contraseña</label>
              <input id="lp" type="password" autocomplete="current-password" required [value]="password()" (input)="password.set(val($event))"></div>
            @if (auth.mode === 'local') {
              <label class="check" style="margin-bottom:.6rem"><input type="checkbox" [checked]="remember()" (change)="remember.set(chk($event))"> Recordarme</label>
            }
            <div class="login-error" role="alert">{{ error() }}</div>
            <button class="btn btn-primary" type="submit" [disabled]="busy()">
              @if (busy()) { <span class="spinner" style="width:16px;height:16px"></span> } @else { <app-icon name="fish" /> } Entrar</button>
            <p class="login-hint">¿Solo quieres probar? Entra con <b>demo</b> / <b>demo</b> · ¿Nuevo? <a href="" (click)="$event.preventDefault(); go('registro')">Crea tu cuenta</a></p>
          </form>
        } @else {
          <form (submit)="$event.preventDefault(); register()" autocomplete="on">
            <div class="grid-2">
              <div class="field"><label for="ru">Usuario</label>
                <input id="ru" autocomplete="username" required maxlength="20" placeholder="pepe_calamares" [value]="r.username()" (input)="r.username.set(val($event).toLowerCase())"></div>
              <div class="field"><label for="rn">Nombre visible</label>
                <input id="rn" autocomplete="nickname" required maxlength="40" placeholder="Pepe Calamares" [value]="r.name()" (input)="r.name.set(val($event))"></div>
            </div>
            @if (r.username() && !usernameOk()) { <div class="hint-err">3–20 caracteres: letras minúsculas, números o _</div> }
            @if (auth.needsEmail) {
              <div class="field"><label for="re">Email</label>
                <input id="re" type="email" autocomplete="email" required placeholder="tu@email.com" [value]="r.email()" (input)="r.email.set(val($event))"></div>
            }
            <div class="grid-2">
              <div class="field"><label for="rp">Contraseña</label>
                <input id="rp" type="password" autocomplete="new-password" required minlength="6" [value]="r.password()" (input)="r.password.set(val($event))"></div>
              <div class="field"><label for="rp2">Repite la contraseña</label>
                <input id="rp2" type="password" autocomplete="new-password" required [value]="r.password2()" (input)="r.password2.set(val($event))"></div>
            </div>
            <div class="field"><label>Elige tu avatar</label>
              <div class="avatar-pick">@for (a of avatars; track a) { <button type="button" [class.on]="a === r.avatar()" (click)="r.avatar.set(a)">{{ a }}</button> }</div></div>
            <div class="login-error" role="alert">{{ error() }}</div>
            <button class="btn btn-accent" type="submit" [disabled]="busy()">
              @if (busy()) { <span class="spinner" style="width:16px;height:16px"></span> } @else { <app-icon name="plus" /> } Crear cuenta</button>
            <p class="login-hint">
              @if (auth.mode === 'local') { 💾 Sin nube configurada, la cuenta se guarda solo en este dispositivo. }
              @else { 🔒 Tu contraseña se guarda cifrada en el servidor. }
            </p>
          </form>
        }
        <a class="guest-link" routerLink="/inicio">← Seguir sin cuenta: previsión, mapa, especies y artículos</a>
      </div>
    </div>`
})
export class LoginPage {
  /** ?redirect=/ruta&motivo=texto (cuando una sección necesita cuenta) */
  readonly redirect = input<string>();
  readonly motivo = input<string>();
  protected target = () => (this.redirect()?.startsWith('/') ? this.redirect()! : '/inicio');
  protected auth = inject(AuthService);
  private router = inject(Router);
  private ui = inject(UiService);
  protected avatars = AVATARS;

  protected tab = signal<Tab>('login');
  protected id = signal('');
  protected password = signal('');
  protected remember = signal(true);
  protected error = signal('');
  protected shake = signal(false);
  protected busy = signal(false);
  protected confirmEmail = signal('');
  protected r = {
    username: signal(''), name: signal(''), email: signal(''), password: signal(''), password2: signal(''), avatar: signal('🎣')
  };
  protected usernameOk = computed(() => USERNAME_RE.test(this.r.username()));

  protected val = (e: Event) => (e.target as HTMLInputElement).value;
  protected chk = (e: Event) => (e.target as HTMLInputElement).checked;

  go(t: Tab) { this.tab.set(t); this.error.set(''); }

  private fail(msg: string) {
    this.error.set(msg);
    this.shake.set(false);
    requestAnimationFrame(() => this.shake.set(true));
  }

  async login() {
    if (!this.id().trim() || !this.password()) return this.fail('Rellena los dos campos');
    this.busy.set(true);
    try {
      const u = await this.auth.login(this.id(), this.password(), this.remember());
      this.router.navigateByUrl(this.target());
      this.ui.toast(`¡Bienvenido a bordo, ${u.name}! 🎣`, 'ok');
    } catch (e) { this.fail((e as Error).message); }
    finally { this.busy.set(false); }
  }

  async register() {
    const r = this.r;
    if (!this.usernameOk()) return this.fail('El usuario debe tener 3–20 caracteres: minúsculas, números o _');
    if (r.username() === 'demo') return this.fail('Ese nombre de usuario está reservado');
    if (!r.name().trim()) return this.fail('Pon un nombre visible');
    if (this.auth.needsEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(r.email().trim())) return this.fail('Escribe un email válido');
    if (r.password().length < 6) return this.fail('La contraseña debe tener al menos 6 caracteres');
    if (r.password() !== r.password2()) return this.fail('Las contraseñas no coinciden');
    this.busy.set(true);
    try {
      const res = await this.auth.register({ username: r.username(), name: r.name(), avatar: r.avatar(), email: r.email(), password: r.password() });
      if (res.needsConfirmation) { this.confirmEmail.set(r.email().trim()); return; }
      this.router.navigateByUrl(this.target());
      this.ui.toast(`¡Cuenta creada! Bienvenido, ${r.name().trim()} 🎣`, 'ok');
    } catch (e) { this.fail((e as Error).message); }
    finally { this.busy.set(false); }
  }
}
