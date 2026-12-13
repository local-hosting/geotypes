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
  const choice = codecChoice(model, map);
  const showingBinary = Boolean(choice && text === choice.binary);
  const route = model.route
    ? {
        color: model.route.color,
        points: model.route.points.slice(0, playbackLength(model)).map((point) => [point[0], point[1]] as [number, number]),
        progress: routeProgress(model),
      }
    : null;
  return {
    url: model.url,
    bytes: showingBinary ? text.length / 2 : new TextEncoder().encode(model.url).length,
    iconSeed: showingBinary ? map.iconSeed(model.openedUrl.trim()) : (text ? map.iconSeed(text) : ''),
    codec: codecState(choice),
    copied: model.copiedHold || (model.copiedUrl.length > 0 && model.url === model.copiedUrl),
    copyHold: model.copiedHold,
    status: model.status,
    route,
    theme: model.theme,
    camera: model.camera && model.cameraGeneration > 0
      ? { ...model.camera, generation: model.cameraGeneration, motion: model.cameraMotion }
      : null,
    playback: {
      run: model.run,
      running: model.running,
      progress: model.progress,
      parts: model.progress == null ? 0 : Math.max(1, playbackLength(model) - 1),
      index: model.progressIndex,
      stepMs: PLAYBACK_STEP_MS,
    },
    pad: derivePad(model, map),
  };
}

/** Playback fills the line. A finished cruise leaves the trail complete. */
function routeProgress(model: BrowserModel): number {
  if (model.progress != null) return model.progress;
  if (!model.running && model.progressIndex > 0) return 1;
  return 0;
}

function derivePad(model: BrowserModel, map: TrailmarkMapPort): TrailmarkPadState {
  const problem = padProblem(model);
  if (problem || !model.camera) return { problem: problem || 'map = none', lines: [] };
  const length = playbackLength(model);
  const stop = model.shownIndex + 1;
  const { lat, lng, zoom } = model.camera;
  const lines: TrailmarkPadLine[] = [
    { name: 'theme', value: model.theme || 'light', choices: ['light', 'dark'] },
    { name: 'scope', value: model.scope || 'route', choices: [] },
    { name: 'stops', value: String(length), choices: series(1, model.frames.length) },
    { name: 'stop', value: String(stop), choices: series(1, length) },
    { name: 'h3', value: map.cellAt(lat, lng, zoom), choices: [] },
    { name: 'zoom', value: trim(zoom), choices: series(2, 18) },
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

function trim(value: number): string {
  return String(Math.round(value * 10000) / 10000);
}

function series(from: number, to: number): string[] {
  const values: string[] = [];
  for (let n = from; n <= to; n += 1) values.push(String(n));
  return values;
}

/** Map link the codec buttons describe. Hex in the bar still belongs to the open map. */
export function codecChoice(model: BrowserModel, map: TrailmarkMapPort): ReturnType<TrailmarkMapPort['codec']> {
  const text = model.url.trim();
  if (map.isReplayUrl(text)) return map.codec(text);
  const opened = model.openedUrl.trim();
  if (!opened) return null;
  const choice = map.codec(opened);
  if (!choice || text !== choice.binary) return null;
  return { ...choice, active: 'binary' };
}

function codecState(choice: ReturnType<TrailmarkMapPort['codec']>): TrailmarkCodecState | null {
  if (!choice) return null;
  return {
    ...choice,
    snapshotLabel: codecLabel('Snapshot', choice.snapshot),
    packedLabel: codecLabel('Packed', choice.packed),
    binaryLabel: choice.binary ? `Binary ${choice.binary.length / 2}` : 'Binary',
  };
}

function codecLabel(name: string, url: string): string {
  return url ? `${name} ${url.length}` : name;
}
