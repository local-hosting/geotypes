import type {
  TrailmarkBrowserState,
  TrailmarkCodecState,
  TrailmarkMapPort,
  TrailmarkPadLine,
  TrailmarkPadState,
} from '../types/browser-session.ts';
import { playbackLength, PLAYBACK_STEP_MS, type BrowserModel } from './browser-model.ts';

export function deriveBrowserState(model: BrowserModel, map: TrailmarkMapPort): TrailmarkBrowserState {
  const text = model.url.trim();
  const route = model.route
    ? {
        color: model.route.color,
        points: model.route.points.map((point) => [point[0], point[1]] as [number, number]),
      }
    : null;
  return {
    url: model.url,
    bytes: new TextEncoder().encode(model.url).length,
    iconSeed: text ? map.iconSeed(text) : '',
    codec: codecState(map.codec(text)),
    copied: model.copiedHold || (model.copiedUrl.length > 0 && model.url === model.copiedUrl),
    copyHold: model.copiedHold,
    status: model.status,
    route,
    theme: model.theme,
    camera: model.camera && model.cameraGeneration > 0
      ? { ...model.camera, generation: model.cameraGeneration }
      : null,
    playback: {
      run: model.run,
      running: model.running,
      progress: model.progress,
      parts: model.progress == null ? 0 : Math.max(1, playbackLength(model) - 1),
      index: model.progressIndex,
      stepMs: PLAYBACK_STEP_MS,
    },
    pad: derivePad(model),
  };
}

function derivePad(model: BrowserModel): TrailmarkPadState {
  const problem = padProblem(model);
  if (problem || !model.camera) return { problem: problem || 'map = none', lines: [] };
  const length = playbackLength(model);
  const shown = model.frames.slice(0, length);
  const stop = model.shownIndex + 1;
  const lines: TrailmarkPadLine[] = [
    { name: 'theme', value: model.theme || 'light', choices: ['light', 'dark'] },
    { name: 'scope', value: model.scope || 'route', choices: model.scope ? [model.scope] : [] },
    { name: 'stops', value: String(length), choices: series(1, model.frames.length) },
    { name: 'stop', value: String(stop), choices: series(1, length) },
    { name: 'lat', value: place(model.camera.lat, 'N', 'S'), choices: unique(shown.map((frame) => place(frame.lat, 'N', 'S'))) },
    { name: 'lng', value: place(model.camera.lng, 'E', 'W'), choices: unique(shown.map((frame) => place(frame.lng, 'E', 'W'))) },
    { name: 'zoom', value: trim(model.camera.zoom), choices: unique([trim(model.camera.zoom), ...series(2, 18)]) },
  ];
  return { problem: '', lines };
}

function padProblem(model: BrowserModel): string {
  if (model.status === 'Not a map URL') return 'address = invalid';
  if (model.status === 'Map URL could not be opened') return 'map = unreadable';
  if (model.openedUrl && model.frames.length === 0) return 'stops = 0';
  if (model.frames.length === 0) return 'map = none';
  return '';
}

function place(value: number, positive: string, negative: string): string {
  const side = value < 0 ? negative : positive;
  return `${trim(Math.abs(value))}° ${side}`;
}

function trim(value: number): string {
  return String(Math.round(value * 10000) / 10000);
}

function series(from: number, to: number): string[] {
  const values: string[] = [];
  for (let n = from; n <= to; n += 1) values.push(String(n));
  return values;
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

function codecState(choice: ReturnType<TrailmarkMapPort['codec']>): TrailmarkCodecState | null {
  if (!choice) return null;
  return {
    ...choice,
    snapshotLabel: codecLabel('Snapshot', choice.snapshot),
    packedLabel: codecLabel('Packed', choice.packed),
  };
}

function codecLabel(name: string, url: string): string {
  return url ? `${name} ${url.length}` : name;
}
