import { MAKI_ICON_BY_SLUG } from '../generated/maki-icons.js';
import { normalizeGeotypeSlug } from '../taxonomy/normalize.js';
import { resolveGeotypeRef, type GeotypeRef } from '../taxonomy/resolve-ref.js';

function lookupMakiIcon(slug: string): string | null {
  const normalized = normalizeGeotypeSlug(slug);
  if (!normalized) return null;
  return (MAKI_ICON_BY_SLUG as Record<string, string>)[normalized] ?? null;
}

/** Mapbox Maki icon name for a geotype slug, or null when the catalog has no icon. */
export function makiIconForSlug(slug: string): string | null {
  return lookupMakiIcon(slug);
}

/** Mapbox Maki icon name for a slug or acronym. */
export function makiIconForGeotypeRef(ref: GeotypeRef): string | null {
  const resolved = resolveGeotypeRef(ref);
  if (!resolved) return null;
  return lookupMakiIcon(resolved.slug);
}
