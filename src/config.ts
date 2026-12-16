import type { ApiMode } from './types';

const rawUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const rawKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const rawCanonicalUrl = import.meta.env.VITE_SUPABASE_CANONICAL_URL as
  | string
  | undefined;

export const SUPABASE_URL = rawUrl?.trim() || '';
export const SUPABASE_ANON_KEY = rawKey?.trim() || '';
// Original Supabase project URL. Set this when VITE_SUPABASE_URL points to a
// reverse proxy, so old Storage links in the database can be rewritten.
export const SUPABASE_CANONICAL_URL = rawCanonicalUrl?.trim() || SUPABASE_URL;

export const IS_SUPABASE_CONFIGURED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

function isDemoRequested(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (new URLSearchParams(window.location.search).get('demo') === '1') {
      return true;
    }
    return window.location.hash.includes('demo=1');
  } catch {
    return false;
  }
}

export const DEMO_REQUESTED = isDemoRequested();

export const API_MODE: ApiMode =
  IS_SUPABASE_CONFIGURED && !DEMO_REQUESTED ? 'supabase' : 'demo';

export const IS_DEMO = API_MODE === 'demo';

export const APP_NAME = 'Ёлка тёплых слов';

export const DEMO_ADMIN_PASSWORD = 'admin';

export const EMPLOYEE_STORAGE_KEY = 'elka-teplyh-slov-employee';
export const SEEN_FINALE_KEY = 'elka-teplyh-slov-seen-finale';
