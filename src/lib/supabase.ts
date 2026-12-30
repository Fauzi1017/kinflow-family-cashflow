import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { SupabaseConfig } from '../types/cashflow';

const CONFIG_STORAGE_KEY = 'kinflow_supabase_config_v1';

const DEFAULT_SUPABASE_URL = 'https://avzdnthqlcjlmpfnrfxi.supabase.co';

export function loadSupabaseConfig(): SupabaseConfig {
  const envUrl = import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
  const envGemini = import.meta.env.VITE_GEMINI_API_KEY || '';

  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SupabaseConfig>;
      return {
        url: parsed.url || envUrl,
        anonKey: parsed.anonKey || envKey,
        householdId: parsed.householdId || '',
        geminiApiKey: parsed.geminiApiKey || envGemini,
      };
    }
  } catch {
    // Ignore storage access errors
  }

  return {
    url: envUrl,
    anonKey: envKey,
    householdId: '',
    geminiApiKey: envGemini,
  };
}

export function saveSupabaseConfig(config: SupabaseConfig): void {
  try {
    localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage errors
  }
}

let cachedClient: SupabaseClient | null = null;
let cachedSignature = '';

export function getSupabaseClient(config: SupabaseConfig): SupabaseClient | null {
  if (!config.url || !config.anonKey || config.url.includes('your-project-id')) {
    return null;
  }
  const signature = `${config.url}::${config.anonKey}`;
  if (cachedClient && cachedSignature === signature) {
    return cachedClient;
  }
  try {
    cachedClient = createClient(config.url.trim(), config.anonKey.trim(), {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
      realtime: {
        params: {
          eventsPerSecond: 5,
        },
      },
    });
    cachedSignature = signature;
    return cachedClient;
  } catch {
    return null;
  }
}

export async function testSupabaseConnection(
  config: SupabaseConfig
): Promise<{ ok: boolean; message: string; householdsCount?: number }> {
  const client = getSupabaseClient(config);
  if (!client) {
    return { ok: false, message: 'Enter a valid Supabase Project URL and Anon Key.' };
  }
  try {
    const { count, error } = await client
      .from('households')
      .select('id', { count: 'exact', head: true });
    if (error) {
      return {
        ok: false,
        message: `Connected to host, but table check returned: ${error.message}. Run supabase/schema.sql first.`,
      };
    }
    return {
      ok: true,
      message: 'Supabase connected! Realtime family cashflow sync is active.',
      householdsCount: count ?? 0,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Unable to reach Supabase host.',
    };
  }
}
