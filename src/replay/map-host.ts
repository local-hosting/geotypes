/** The host half of a `map://` link: an admin region when one fits, else the outer H3 scope cell. */

import { cellToParent, getResolution, latLngToCell } from 'h3-js';

import { CELL_REGION } from '../generated/region-cells.js';
import type { MapRegion, MapReplayBounds, MapReplayFrame } from '../types/replay.js';
import {
  MAP_SCOPE_MIN_RESOLUTION,
  compactH3CellId,
  expandH3CellId,
  scopeResolutionFromZoom,
} from './cells.js';

const REGION_FINE = 6;
const REGION_COARSE = 3;
const regionKeys = new Set(Object.values(CELL_REGION));

/**
 * Finest H3 cell that contains every place the replay shows, without padding `f`s.
 * Points are indexed at each resolution, not walked up by parent: H3 children do not nest exactly.
 */
export function outerMapScopeCell(frames: readonly MapReplayFrame[]): string | null {
  const points = frames.flatMap(framePoints);
  if (points.length === 0) return null;
  const finest = Math.min(...frames.map((frame) => scopeResolutionFromZoom(frame.camera.zoom)));
  for (let resolution = finest; resolution >= MAP_SCOPE_MIN_RESOLUTION; resolution -= 1) {
    const cells = new Set(points.map(([lat, lng]) => latLngToCell(lat, lng, resolution)));
    const [cell] = cells;
    if (cells.size === 1 && cell) return compactH3CellId(cell);
  }
  return null;
}

export function scopeCellCovers(cell: string, frames: readonly MapReplayFrame[]): boolean {
  const full = expandH3CellId(cell);
  let resolution = 0;
  try {
    resolution = getResolution(full);
  } catch {
    return false;
  }
  return frames.every((frame) =>
    framePoints(frame).every(([lat, lng]) => latLngToCell(lat, lng, resolution) === full),
  );
}

/** True when this country has a local code for that admin region. */
export function hasRegion(country: string, code: string): boolean {
  return regionKeys.has(`${country}/${code}`);
}

/** Country and region when every place in the replay sits in one local region. */
export function regionForFrames(frames: readonly MapReplayFrame[]): MapRegion | null {
  let place: MapRegion | null = null;
  for (const frame of frames) {
    for (const [lat, lng] of framePoints(frame)) {
      const region = regionAt(lat, lng);
      if (!region) return null;
      const split = region.indexOf('/');
      const next = { country: region.slice(0, split), code: region.slice(split + 1) };
      if (place && (place.country !== next.country || place.code !== next.code)) return null;
      place = next;
    }
  }
  return place;
}

/** True when every frame point resolves to this country and region code. */
export function framesUseRegion(
  country: string,
  code: string,
  frames: readonly MapReplayFrame[],
): boolean {
  const key = `${country}/${code}`;
  return frames.every((frame) => framePoints(frame).every(([lat, lng]) => regionAt(lat, lng) === key));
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

/** `[lat, lng]` for the camera center and each viewport corner. */
function framePoints(frame: MapReplayFrame): Array<[number, number]> {
  const [lng, lat] = frame.camera.center;
  const points: Array<[number, number]> = [[lat, lng]];
  if (frame.viewport) points.push(...corners(frame.viewport));
  return points;
}

function corners(view: MapReplayBounds): Array<[number, number]> {
  return [
    [view.south, view.west],
    [view.south, view.east],
    [view.north, view.east],
    [view.north, view.west],
  ];
}
