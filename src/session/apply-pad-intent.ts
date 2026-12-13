import type { TrailmarkPadField, TrailmarkMapPort } from '../types/browser-session.ts';
import { stopPlayback, type BrowserModel } from './browser-model.ts';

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
      applyTheme(model, value);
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
    case 'lat':
      applyAxis(model, 'lat', value);
      return;
    case 'lng':
      applyAxis(model, 'lng', value);
      return;
    case 'zoom':
      applyZoom(model, value);
      return;
    default: {
      const unreachable: never = field;
      throw new Error(`Unknown pad field: ${String(unreachable)}`);
    }
  }
}

function applyTheme(model: BrowserModel, value: string): void {
  const theme = value.toLowerCase();
  if (theme === 'light' || theme === 'dark') model.theme = theme;
}

function applyScope(model: BrowserModel, value: string, map: TrailmarkMapPort): void {
  const center = map.cellCenter(value);
  if (!center || !model.camera) return;
  model.scope = value.trim().toLowerCase();
  place(model, { ...model.camera, lat: center.lat, lng: center.lng });
}

function applyStops(model: BrowserModel, value: string): void {
  const count = readCount(value, model.frames.length);
  if (count === null) return;
  model.stopLimit = count;
  if (model.shownIndex > count - 1) applyStop(model, String(count));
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

function applyAxis(model: BrowserModel, axis: 'lat' | 'lng', value: string): void {
  if (!model.camera) return;
  const next = axis === 'lat' ? readDegrees(value, 'N', 'S') : readDegrees(value, 'E', 'W');
  if (next === null) return;
  place(model, { ...model.camera, [axis]: next });
}

function applyZoom(model: BrowserModel, value: string): void {
  if (!model.camera) return;
  const zoom = Number(value);
  if (!Number.isFinite(zoom) || zoom < 0 || zoom > 24) return;
  place(model, { ...model.camera, zoom });
}

function place(model: BrowserModel, camera: NonNullable<BrowserModel['camera']>): void {
  model.camera = camera;
  model.cameraGeneration += 1;
}

function readCount(value: string, max: number): number | null {
  const count = Number(value);
  if (!Number.isInteger(count) || count < 1 || count > max) return null;
  return count;
}

function readDegrees(text: string, positive: string, negative: string): number | null {
  const match = text.trim().replace('°', '').match(/^(-?\d+(?:\.\d+)?)(?:\s*([A-Za-z]))?$/);
  if (!match) return null;
  const magnitude = Number(match[1]);
  if (!Number.isFinite(magnitude)) return null;
  const side = (match[2] ?? '').toUpperCase();
  if (!side) return magnitude;
  if (side === positive) return Math.abs(magnitude);
  if (side === negative) return -Math.abs(magnitude);
  return null;
}
