import type { TrailmarkBrowserIntent, TrailmarkCodec, TrailmarkMapPort } from '../types/browser-session.ts';
import { applyPadEdit, seeCamera } from './apply-pad-intent.ts';
import { codecChoice } from './derive-browser-state.ts';
import {
  advancePlaybackCamera,
  advancePlaybackClock,
  showMapUrl,
  stopPlayback,
  type BrowserModel,
} from './browser-model.ts';

export function applyBrowserIntent(
  model: BrowserModel,
  intent: TrailmarkBrowserIntent,
  map: TrailmarkMapPort,
): void {
  switch (intent.type) {
    case 'url.input':
      applyUrlText(model, intent.url, false, map);
      return;
    case 'url.replace':
      applyUrlText(model, intent.url, true, map);
      return;
    case 'url.paste':
      applyPaste(model, intent.url, map);
      return;
    case 'url.submit':
      applySubmit(model, map);
      return;
    case 'url.copy':
      model.copiedUrl = model.url;
      model.copiedHold = true;
      model.effects.push({ name: 'trailmark:url:copy', url: model.url.trim() });
      return;
    case 'url.copy.release':
      model.copiedHold = false;
      return;
    case 'codec.choose':
      applyCodec(model, intent.codec, map);
      return;
    case 'playback.step':
      advancePlaybackCamera(model);
      return;
    case 'playback.clock':
      advancePlaybackClock(model, intent.now);
      return;
    case 'pad.edit':
      applyPadEdit(model, intent.field, intent.value, map);
      return;
    case 'camera.frame':
      seeCamera(model, map, intent, 'map');
      return;
    default: {
      const unknown: never = intent;
      throw new Error(`Unknown browser intent: ${JSON.stringify(unknown)}`);
    }
  }
}

function applyUrlText(model: BrowserModel, url: string, reopen: boolean, map: TrailmarkMapPort): void {
  model.url = url;
  if (reopen) model.openedUrl = '';
  const text = url.trim();
  model.effects.push({ name: 'trailmark:url:input', url: text });
  if (!map.isReplayUrl(text) || text === model.openedUrl) return;
  showMapUrl(model, text, map);
  model.effects.push({ name: 'trailmark:url:change', url: text });
}

function applyPaste(model: BrowserModel, url: string, map: TrailmarkMapPort): void {
  const text = url.trim();
  applyUrlText(model, text, true, map);
  model.effects.push({ name: 'trailmark:url:paste', url: text });
  if (!map.isReplayUrl(text)) applySubmit(model, map);
}

function applySubmit(model: BrowserModel, map: TrailmarkMapPort): void {
  const text = model.url.trim();
  model.effects.push({ name: 'trailmark:url:submit', url: text });
  if (!map.isReplayUrl(text)) {
    stopPlayback(model);
    model.status = text ? 'Not a map URL' : '';
    return;
  }
  showMapUrl(model, text, map);
}

function applyCodec(model: BrowserModel, codec: TrailmarkCodec, map: TrailmarkMapPort): void {
  const choice = codecChoice(model, map);
  const next = choice?.[codec];
  if (!next || next === model.url.trim()) return;
  model.url = next;
  if (codec !== 'binary') model.openedUrl = next;
  model.effects.push({ name: 'trailmark:url:input', url: next });
}
