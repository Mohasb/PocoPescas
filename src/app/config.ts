/*
 * Configuración de POCOPESCAS.
 *
 * SUPABASE (datos compartidos entre todos los usuarios y dispositivos)
 *  - Déjalo vacío para funcionar solo en local (cada dispositivo con sus datos).
 *  - Rellénalo con los datos de tu proyecto: Supabase → Project Settings → API
 *      url:     "Project URL"            (https://xxxx.supabase.co)
 *      anonKey: "anon public" / "publishable key"
 *  - Antes, ejecuta supabase/setup.sql en el SQL Editor de Supabase.
 *
 * Estas dos claves están pensadas para ir en el navegador (son públicas).
 */
export const APP_CONFIG = {
  supabase: {
    url: 'https://jgevimqypccrtqmugwnh.supabase.co',
    anonKey: 'sb_publishable_BuNeMcESRmBH5272cIsgLw_B70j4Ji8'
  },
  /** Cada cuánto se refrescan los datos de la comunidad (ms) */
  communityRefreshMs: 60_000
};

export const isSupabaseConfigured = () => !!(APP_CONFIG.supabase.url && APP_CONFIG.supabase.anonKey);
