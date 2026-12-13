import { brightenHex } from '../../../../waystone/src/core/utils/color/index.ts';
import type { TrailmarkCameraMotion, TrailmarkCameraStop, TrailmarkMapPort, TrailmarkUrlEffect } from '../types/browser-session.ts';

export const PLAYBACK_STEP_MS = 900;

/** Dark maps keep the route hue and lift its value so the line and icon stay readable. */
const DARK_ROUTE_LIFT = 0.62;

function routeColor(map: TrailmarkMapPort, points: [number, number][], theme: string): string {
  const color = map.color(points.map(([lng, lat]) => `${lng},${lat}`).join(';'));
  return theme === 'dark' ? brightenHex(color, DARK_ROUTE_LIFT) : color;
}

export type BrowserModel = {
  url: string;
  openedUrl: string;
  copiedUrl: string;
  copiedHold: boolean;
  status: string;
  route: { points: [number, number][]; color: string } | null;
  frames: TrailmarkCameraStop[];
  camera: TrailmarkCameraStop | null;
  cameraIndex: number;
  cameraGeneration: number;
  cameraMotion: TrailmarkCameraMotion;
  theme: string;
  scope: string;
  stopLimit: number;
  shownIndex: number;
  run: number;
  running: boolean;
  startedAt: number | null;
  progress: number | null;
  progressIndex: number;
  effects: TrailmarkUrlEffect[];
};

export function createBrowserModel(): BrowserModel {
  return {
    url: '',
    openedUrl: '',
    copiedUrl: '',
    copiedHold: false,
    status: '',
    route: null,
    frames: [],
    camera: null,
    cameraIndex: 0,
    cameraGeneration: 0,
    cameraMotion: 'jump',
    theme: '',
    scope: '',
    stopLimit: 0,
    shownIndex: 0,
    run: 0,
    running: false,
    startedAt: null,
    progress: null,
    progressIndex: 0,
    effects: [],
  };
}

export function stopPlayback(model: BrowserModel): void {
  model.running = false;
  model.startedAt = null;
  model.progress = null;
  model.progressIndex = 0;
}

export function showMapUrl(model: BrowserModel, text: string, map: TrailmarkMapPort): void {
  model.openedUrl = text;
  try {
    const frames = map.frames(text);
    model.status = '';
    model.scope = map.scope(text);
    model.theme = frames[0]?.theme || 'light';
    if (frames.length === 0) {
      model.frames = [];
      model.stopLimit = 0;
      model.route = null;
      model.camera = null;
      stopPlayback(model);
      return;
    }
    const points = frames.map((stop) => [stop.lng, stop.lat] as [number, number]);
    model.route = {
      color: routeColor(map, points, model.theme),
      points,
    };
    model.frames = frames;
    model.stopLimit = frames.length;
    model.shownIndex = 0;
    model.camera = frames[0] ?? null;
    model.cameraMotion = frames.length > 1 ? 'fit' : 'jump';
    model.cameraGeneration += 1;
    model.cameraIndex = 1;
    model.run += 1;
    model.running = true;
    model.startedAt = null;
    model.progress = null;
    model.progressIndex = 0;
  } catch {
    stopPlayback(model);
    model.status = 'Map URL could not be opened';
  }
}

/** Time-based ring. The camera interval is a separate intent. */
export function advancePlaybackClock(model: BrowserModel, now: number): void {
  if (!model.running || playbackLength(model) === 0) return;
  if (model.startedAt == null) model.startedAt = now;
  const length = playbackLength(model);
  const parts = Math.max(1, length - 1);
  const span = parts * PLAYBACK_STEP_MS;
  const ratio = Math.min(1, (now - model.startedAt) / span);
  const last = length - 1;
  model.progressIndex = ratio >= 1 ? last : Math.min(last, Math.floor(ratio * parts));
  model.shownIndex = model.progressIndex;
  if (ratio >= 1) {
    model.running = false;
    model.startedAt = null;
    model.progress = null;
    return;
  }
  model.progress = ratio;
}

export function advancePlaybackCamera(model: BrowserModel): void {
  if (!model.running) return;
  if (playbackLength(model) > 1) return;
  if (model.cameraIndex >= playbackLength(model)) {
    model.running = false;
    return;
  }
  const next = model.frames[model.cameraIndex];
  if (!next) return;
  model.shownIndex = model.cameraIndex;
  model.camera = next;
  model.cameraMotion = 'jump';
  model.cameraGeneration += 1;
  model.cameraIndex += 1;
}

export function playbackLength(model: BrowserModel): number {
  if (model.frames.length === 0 || model.stopLimit < 1) return 0;
  return Math.min(model.frames.length, model.stopLimit);
}
