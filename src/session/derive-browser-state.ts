import type { TrailmarkBrowserState, TrailmarkCodecState, TrailmarkMapPort } from '../types/browser-session.ts';
import { PLAYBACK_STEP_MS, type BrowserModel } from './browser-model.ts';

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
    camera: model.camera && model.cameraGeneration > 0
      ? { ...model.camera, generation: model.cameraGeneration }
      : null,
    playback: {
      run: model.run,
      running: model.running,
      progress: model.progress,
      parts: model.progress == null ? 0 : Math.max(1, model.frames.length - 1),
      index: model.progressIndex,
      stepMs: PLAYBACK_STEP_MS,
    },
  };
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
