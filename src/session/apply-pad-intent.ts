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
      applyZoom(model, value);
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

function applyCell(model: BrowserModel, value: string, map: TrailmarkMapPort): void {
  const center = map.cellCenter(value);
  if (!center || !model.camera) return;
  place(model, { ...model.camera, lat: center.lat, lng: center.lng });
}

function applyZoom(model: BrowserModel, value: string): void {
  if (!model.camera) return;
  const zoom = Number(value);
  if (!Number.isFinite(zoom) || zoom < 0 || zoom > 24) return;
  place(model, { ...model.camera, zoom });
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
