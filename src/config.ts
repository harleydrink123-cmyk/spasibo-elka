import type { ApiMode } from './types';

const rawUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const rawKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const SUPABASE_URL = rawUrl?.trim() || '';
export const SUPABASE_ANON_KEY = rawKey?.trim() || '';

export const IS_SUPABASE_CONFIGURED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const API_MODE: ApiMode = IS_SUPABASE_CONFIGURED ? 'supabase' : 'demo';

export const IS_DEMO = API_MODE === 'demo';

export const APP_NAME = 'Ёлка тёплых слов';

export const DEMO_ADMIN_PASSWORD = 'admin';

export const EMPLOYEE_STORAGE_KEY = 'elka-teplyh-slov-employee';
export const SEEN_FINALE_KEY = 'elka-teplyh-slov-seen-finale';
