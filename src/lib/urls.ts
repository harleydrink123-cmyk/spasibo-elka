import { SUPABASE_CANONICAL_URL, SUPABASE_URL } from '../config';

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

const apiBase = stripTrailingSlash(SUPABASE_URL);
const canonicalBase = stripTrailingSlash(SUPABASE_CANONICAL_URL || SUPABASE_URL);
const hasPhotoProxy = Boolean(
  apiBase && canonicalBase && apiBase !== canonicalBase,
);

/**
 * Photo URLs in the database point to the canonical Supabase Storage host.
 * When the app talks to Supabase through a reverse proxy, rewrite them to the
 * same proxy base so images also load on networks where Supabase is blocked.
 */
export function toDisplayPhotoUrl(url: string | null | undefined): string | null {
  if (!url) return url ?? null;
  if (hasPhotoProxy && url.startsWith(canonicalBase)) {
    return `${apiBase}${url.slice(canonicalBase.length)}`;
  }
  return url;
}

/**
 * Convert a photo URL received from the browser back to the canonical
 * Supabase Storage URL before storing it in the database.
 */
export function toCanonicalPhotoUrl(url: string | null | undefined): string | null {
  if (!url) return url ?? null;
  if (hasPhotoProxy && url.startsWith(apiBase)) {
    return `${canonicalBase}${url.slice(apiBase.length)}`;
  }
  return url;
}

/** Rewrite every `photoUrl` field in an API response, including nested ones. */
export function rewritePhotoUrls<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => rewritePhotoUrls(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const source = value as Record<string, unknown>;
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(source)) {
      result[key] =
        key === 'photoUrl' && typeof item === 'string'
          ? toDisplayPhotoUrl(item)
          : rewritePhotoUrls(item);
    }
    return result as T;
  }
  return value;
}
