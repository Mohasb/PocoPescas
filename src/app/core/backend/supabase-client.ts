/* Cliente de Supabase compartido (auth + datos + fotos), cargado bajo demanda */
import type { SupabaseClient } from '@supabase/supabase-js';
import { APP_CONFIG } from '../../config';

let client: Promise<SupabaseClient> | null = null;

export function supabaseClient(): Promise<SupabaseClient> {
  client ??= import('@supabase/supabase-js').then(m =>
    m.createClient(APP_CONFIG.supabase.url, APP_CONFIG.supabase.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'pocopescas-auth' }
    }));
  return client;
}
