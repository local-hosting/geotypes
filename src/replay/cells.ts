/** Compact H3 ids (no trailing `f` padding) and the zoom → resolution curves map links rely on. */

const H3_INDEX_HEX_LEN = 15;

/** Coarsest scope cell a map link uses: country scale, never hemispheric. */
export const MAP_SCOPE_MIN_RESOLUTION = 2;

const ZOOM_RESOLUTION_MIN = 6;
const ZOOM_RESOLUTION_MAX = 15;
const ZOOM_RESOLUTION_FACTOR = 16 / 23;

export function compactH3CellId(cellId: string): string {
  const normalized = cellId.trim().toLowerCase();
  const compact = normalized.replace(/f+$/i, '');
  return compact || normalized;
}

export function expandH3CellId(cellId: string): string {
  const normalized = cellId.trim().toLowerCase();
  if (normalized.length >= H3_INDEX_HEX_LEN) return normalized.slice(0, H3_INDEX_HEX_LEN);
  return normalized.padEnd(H3_INDEX_HEX_LEN, 'f');
}

/** Path cell resolution for a camera zoom: `round(zoom × 16/23)` in `[6, 15]`. */
export function pathResolutionFromZoom(zoom: number): number {
  return clamp(Math.round(zoom * ZOOM_RESOLUTION_FACTOR), ZOOM_RESOLUTION_MIN);
}

/** Scope cell resolution for a camera zoom: `floor(zoom × 16/23)` in `[2, 15]`. */
export function scopeResolutionFromZoom(zoom: number): number {
  return clamp(Math.floor(zoom * ZOOM_RESOLUTION_FACTOR), MAP_SCOPE_MIN_RESOLUTION);
}

function clamp(resolution: number, min: number): number {
  return Math.min(Math.max(resolution, min), ZOOM_RESOLUTION_MAX);
}
