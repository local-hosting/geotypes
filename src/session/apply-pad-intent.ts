import type { TrailmarkPadField, TrailmarkMapPort } from '../types/browser-session.ts';
import { stopPlayback, showMapUrl, type BrowserModel } from './browser-model.ts';

export function applyPadEdit(
  model: BrowserModel,
  field: TrailmarkPadField,
  value: string,
  map: TrailmarkMapPort,
): void {
  if (model.frames.length === 0 || !model.camera) return;
  stopPlayback(model);
  switch (field) {
    case 'theme':
      applyTheme(model, value, map);
      return;
    case 'scope':
      applyScope(model, value, map);
      return;
    case 'stops':
      applyStops(model, value);
      return;
    case 'stop':
      applyStop(model, value);
      return;
    case 'h3':
      applyCell(model, value, map);
      return;
    case 'zoom':
      applyZoom(model, value, map);
      return;
    default: {
      const unreachable: never = field;
      throw new Error(`Unknown pad field: ${String(unreachable)}`);
    }
  }
}

function applyTheme(model: BrowserModel, value: string, map: TrailmarkMapPort): void {
  const theme = value.toLowerCase();
  if (theme !== 'light' && theme !== 'dark') return;
  if (theme === model.theme) return;
  const source = model.openedUrl.trim() || model.url.trim();
  const next = map.themedUrl(source, theme);
  if (!next || next === source) return;
  model.url = next;
  showMapUrl(model, next, map);
  model.effects.push({ name: 'trailmark:url:input', url: next });
}

function applyScope(model: BrowserModel, value: string, map: TrailmarkMapPort): void {
  const center = map.cellCenter(value);
  if (!center || !model.camera) return;
  model.scope = value.trim().toLowerCase();
  seeCamera(model, map, { ...model.camera, lat: center.lat, lng: center.lng }, 'place');
}

function applyStops(model: BrowserModel, value: string): void {
  const count = readCount(value, model.frames.length);
  if (count === null || count === model.stopLimit) return;
  model.stopLimit = count;
  if (count === 1 || model.shownIndex > count - 1) {
    applyStop(model, String(Math.min(model.shownIndex + 1, count)));
    return;
  }
  model.cameraMotion = 'fit';
  model.cameraGeneration += 1;
}

function applyStop(model: BrowserModel, value: string): void {
  const count = readCount(value, model.stopLimit);
  if (count === null) return;
  const frame = model.frames[count - 1];
  if (!frame) return;
  model.shownIndex = count - 1;
  model.cameraIndex = count;
  place(model, { lng: frame.lng, lat: frame.lat, zoom: frame.zoom, theme: frame.theme });
}

function applyCell(model: BrowserModel, value: string, map: TrailmarkMapPort): void {
  const center = map.cellCenter(value);
  if (!center || !model.camera) return;
  seeCamera(model, map, { ...model.camera, lat: center.lat, lng: center.lng }, 'place');
}

function applyZoom(model: BrowserModel, value: string, map: TrailmarkMapPort): void {
  if (!model.camera) return;
  seeCamera(model, map, { ...model.camera, zoom: Number(value) }, 'zoom');
}

/**
 * One camera for the notes, the map, and the address.
 * `map` records where the map already is. `zoom` and `place` ask the map to move.
 */
export function seeCamera(
  model: BrowserModel,
  map: TrailmarkMapPort,
  next: { lat: number; lng: number; zoom: number },
  cause: 'zoom' | 'place' | 'map',
): void {
  if (!model.camera) return;
  const lat = trimCoord(next.lat);
  const lng = trimCoord(next.lng);
  const zoom = trimCoord(next.zoom);
  if (lat == null || lng == null || zoom == null || zoom < 0 || zoom > 24) return;
  if (model.camera.lat === lat && model.camera.lng === lng && model.camera.zoom === zoom) return;
  model.camera = { ...model.camera, lat, lng, zoom };
  if (cause !== 'map') {
    model.cameraMotion = 'fly';
    model.cameraGeneration += 1;
  }
  const moveCenter = cause === 'place' || (cause === 'map' && model.cameraMotion !== 'fit');
  writeCameraLink(model, map, moveCenter ? model.shownIndex : null);
}

function trimCoord(value: number): number | null {
  if (!Number.isFinite(value)) return null;
  return Math.round(value * 10000) / 10000;
}

/** A null stop changes zoom on every frame and leaves the places alone. */
function writeCameraLink(model: BrowserModel, map: TrailmarkMapPort, stop: number | null): void {
  const camera = model.camera;
  if (!camera) return;
  const source = model.openedUrl.trim() || model.url.trim();
  const next = map.cameraUrl(source, camera, stop);
  if (!next || next === source) return;
  model.url = next;
  model.openedUrl = next;
  model.frames = model.frames.map((frame, index) => ({
    ...frame,
    zoom: camera.zoom,
    ...(stop === index ? { lng: camera.lng, lat: camera.lat } : {}),
  }));
  if (model.route && stop != null && model.frames[stop]) {
    const points = model.route.points.slice();
    const frame = model.frames[stop];
    points[stop] = [frame.lng, frame.lat];
    model.route = { ...model.route, points };
  }
  model.effects.push({ name: 'trailmark:url:input', url: next });
}

function place(model: BrowserModel, camera: NonNullable<BrowserModel['camera']>): void {
  model.camera = camera;
  model.cameraMotion = 'fly';
  model.cameraGeneration += 1;
}

function readCount(value: string, max: number): number | null {
  const count = Number(value);
  if (!Number.isInteger(count) || count < 1 || count > max) return null;
  return count;
}
