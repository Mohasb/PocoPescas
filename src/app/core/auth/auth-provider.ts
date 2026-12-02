/*
 * Contrato de autenticación. Igual que DataBackend, es intercambiable:
 *   - LocalAuthProvider:    users.json + cuentas creadas en este dispositivo
 *   - SupabaseAuthProvider: cuentas reales con Supabase Auth (email + contraseña)
 */
import { PublicUser } from '../models';

export interface RegisterRequest {
  username: string;
  name: string;
  avatar: string;
  email?: string;
  password: string;
}

export interface RegisterResult {
  user: PublicUser | null;
  /** true si hay que confirmar el email antes de poder entrar */
  needsConfirmation: boolean;
}

export abstract class AuthProvider {
  abstract readonly mode: 'local' | 'cloud';
  /** ¿El registro pide email? */
  abstract readonly needsEmail: boolean;
  /** Recupera la sesión guardada al arrancar la app */
  abstract restore(): Promise<PublicUser | null>;
  /** Lanza Error con un mensaje legible si falla */
  abstract login(identifier: string, password: string, remember: boolean): Promise<PublicUser>;
  abstract register(r: RegisterRequest): Promise<RegisterResult>;
  abstract logout(): Promise<void>;
  /** ¿Está libre este nombre de usuario? */
  abstract isUsernameFree(username: string): Promise<boolean>;
}

export const USERNAME_RE = /^[a-z0-9_]{3,20}$/;
export const AVATARS = ['🎣', '🐟', '🦑', '🐙', '🦈', '🐬', '🐠', '🦀', '🐊', '⚓', '🌊', '🛶', '🐳', '🦐', '🪝', '🏝️'];

/** SHA-256 en hexadecimal (para no guardar contraseñas en claro en el dispositivo) */
export async function sha256(text: string): Promise<string> {
  if (!crypto?.subtle) return 'plain:' + text;
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
