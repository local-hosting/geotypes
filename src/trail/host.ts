/**
 * The host half of a `map://` link: an admin region when every waypoint sits in one,
 * else the finest H3 scope cell that holds them all.
 */

import { cellToParent, getResolution, latLngToCell } from 'h3-js';

import { CELL_REGION } from '../generated/region-cells.js';
import type { MapRegion, Waypoint } from '../types/trail.js';

const H3_INDEX_HEX_LEN = 15;
const MAP_SCOPE_MIN_RESOLUTION = 2;
const ZOOM_RESOLUTION_MIN = 6;
const ZOOM_RESOLUTION_MAX = 15;
const ZOOM_RESOLUTION_FACTOR = 16 / 23;
/** Scope zoom for trails whose waypoints carry no view. */
const DEFAULT_SCOPE_ZOOM = 12;
const REGION_FINE = 6;
const REGION_COARSE = 3;
const regionKeys = new Set(Object.values(CELL_REGION));

/** H3 id without trailing `f` padding. */
export function compactH3CellId(cellId: string): string {
  const normalized = cellId.trim().toLowerCase();
  return normalized.replace(/f+$/i, '') || normalized;
}

export function expandH3CellId(cellId: string): string {
  const normalized = cellId.trim().toLowerCase();
  if (normalized.length >= H3_INDEX_HEX_LEN) return normalized.slice(0, H3_INDEX_HEX_LEN);
  return normalized.padEnd(H3_INDEX_HEX_LEN, 'f');
}

/** Path cell resolution for a camera zoom: `round(zoom × 16/23)` in `[6, 15]`. */
export function pathResolutionFromZoom(zoom: number): number {
  return clampResolution(Math.round(zoom * ZOOM_RESOLUTION_FACTOR), ZOOM_RESOLUTION_MIN);
}

/**
 * Finest H3 cell that contains every waypoint, without padding `f`s.
 * Points are indexed at each resolution, not walked up by parent: H3 children do not nest exactly.
 */
export function outerScopeCell(waypoints: readonly Waypoint[]): string | null {
  if (waypoints.length === 0) return null;
  const zooms = waypoints.map((point) => point.view?.zoom ?? DEFAULT_SCOPE_ZOOM);
  const finest = Math.min(...zooms.map(scopeResolutionFromZoom));
  for (let resolution = finest; resolution >= MAP_SCOPE_MIN_RESOLUTION; resolution -= 1) {
    const cells = new Set(waypoints.map(({ position: [lng, lat] }) => latLngToCell(lat, lng, resolution)));
    const [cell] = cells;
    if (cells.size === 1 && cell) return compactH3CellId(cell);
  }
  return null;
}

export function scopeCellCovers(cell: string, waypoints: readonly Waypoint[]): boolean {
  const full = expandH3CellId(cell);
  let resolution = 0;
  try {
    resolution = getResolution(full);
  } catch {
    return false;
  }
  return waypoints.every(({ position: [lng, lat] }) => latLngToCell(lat, lng, resolution) === full);
}

/** True when this country has a local code for that admin region. */
export function hasRegion(country: string, code: string): boolean {
  return regionKeys.has(`${country}/${code}`);
}

/** Country and region when every waypoint sits in one local region. */
export function regionForWaypoints(waypoints: readonly Waypoint[]): MapRegion | null {
  let place: MapRegion | null = null;
  for (const { position: [lng, lat] } of waypoints) {
    const region = regionAt(lat, lng);
    if (!region) return null;
    const split = region.indexOf('/');
    const next = { country: region.slice(0, split), code: region.slice(split + 1) };
    if (place && (place.country !== next.country || place.code !== next.code)) return null;
    place = next;
  }
  return place;
}

export function waypointsUseRegion(country: string, code: string, waypoints: readonly Waypoint[]): boolean {
  const key = `${country}/${code}`;
  return waypoints.every(({ position: [lng, lat] }) => regionAt(lat, lng) === key);
}

/** Rough continent of a position, for hosts without a region. */
export function continentOf([lng, lat]: readonly [number, number]): string {
  if (lng < -25) return lat >= 12 ? 'na' : 'sa';
  if (lat <= -10 && lng >= 110) return 'oc';
  if (lat >= 36 && lng < 40) return 'eu';
  if (lng > -20 && lng < 52 && lat < 37 && !(lng > 34 && lat > 12)) return 'af';
  return 'as';
}

function scopeResolutionFromZoom(zoom: number): number {
  return clampResolution(Math.floor(zoom * ZOOM_RESOLUTION_FACTOR), MAP_SCOPE_MIN_RESOLUTION);
}

function clampResolution(resolution: number, min: number): number {
  return Math.min(Math.max(resolution, min), ZOOM_RESOLUTION_MAX);
}

function regionAt(lat: number, lng: number): string | null {
  const fine = latLngToCell(lat, lng, REGION_FINE);
  for (let resolution = REGION_FINE; resolution >= REGION_COARSE; resolution -= 1) {
    const cell = resolution === REGION_FINE ? fine : cellToParent(fine, resolution);
    const region = CELL_REGION[compactH3CellId(cell)];
    if (region) return region;
  }
  return null;
}
