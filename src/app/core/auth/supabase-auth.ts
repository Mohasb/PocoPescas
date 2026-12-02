/*
 * Autenticación real con Supabase Auth (email + contraseña).
 * El nombre de usuario, el nombre visible y el avatar se guardan en los
 * metadatos de la cuenta. Se entra con el email (así nadie puede averiguar
 * el email de otro a partir de su nombre de usuario).
 */
import type { User as SbUser } from '@supabase/supabase-js';
import { supabaseClient } from '../backend/supabase-client';
import { PublicUser } from '../models';
import { AuthProvider, RegisterRequest, RegisterResult } from './auth-provider';

const toUser = (u: SbUser): PublicUser => ({
  id: u.id, email: u.email,
  username: (u.user_metadata?.['username'] as string) || (u.email || '').split('@')[0],
  name: (u.user_metadata?.['name'] as string) || (u.email || 'Pescador'),
  avatar: (u.user_metadata?.['avatar'] as string) || '🎣'
});

const ERRORS: [RegExp, string][] = [
  [/invalid login credentials/i, 'Email/usuario o contraseña incorrectos'],
  [/email not confirmed/i, 'Confirma tu email antes de entrar (revisa tu correo y la carpeta de spam)'],
  [/already registered|already exists/i, 'Ya existe una cuenta con ese email'],
  [/password should be at least/i, 'La contraseña es demasiado corta'],
  [/rate limit/i, 'Demasiados intentos. Espera unos minutos'],
  [/invalid.*email|email.*invalid/i, 'El email no es válido']
];
const friendly = (msg: string) => ERRORS.find(([re]) => re.test(msg))?.[1] ?? msg;

export class SupabaseAuthProvider extends AuthProvider {
  readonly mode = 'cloud' as const;
  readonly needsEmail = true;

  async restore() {
    const { data } = await (await supabaseClient()).auth.getSession();
    return data.session ? toUser(data.session.user) : null;
  }

  async login(identifier: string, password: string): Promise<PublicUser> {
    const sb = await supabaseClient();
    if (!identifier.includes('@')) throw new Error('Entra con el email con el que te registraste');
    const email = identifier.trim();
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error || !data.user) throw new Error(friendly(error?.message || 'No se pudo entrar'));
    return toUser(data.user);
  }

  async isUsernameFree(username: string) {
    const sb = await supabaseClient();
    const { data, error } = await sb.rpc('pocopescas_username_taken', { p_username: username.toLowerCase() });
    if (error) return true; // si falla la comprobación, deja seguir: la base de datos tiene la última palabra
    return !data;
  }

  async register(r: RegisterRequest): Promise<RegisterResult> {
    if (!(await this.isUsernameFree(r.username))) throw new Error('Ese nombre de usuario ya existe');
    const sb = await supabaseClient();
    const { data, error } = await sb.auth.signUp({
      email: r.email!.trim(), password: r.password,
      options: {
        data: { username: r.username.toLowerCase(), name: r.name.trim(), avatar: r.avatar },
        emailRedirectTo: location.origin + location.pathname
      }
    });
    if (error) throw new Error(friendly(error.message));
    // Si Supabase exige confirmar el email, no hay sesión hasta que se confirme
    return { user: data.session && data.user ? toUser(data.user) : null, needsConfirmation: !data.session };
  }

  async logout() { await (await supabaseClient()).auth.signOut(); }
}
