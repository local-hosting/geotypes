import type {
  TrailmarkBrowserIntent,
  TrailmarkBrowserListener,
  TrailmarkBrowserSession,
  TrailmarkMapPort,
  TrailmarkUrlEffect,
} from '../types/browser-session.ts';
import { applyBrowserIntent } from './apply-browser-intent.ts';
import { createBrowserModel } from './browser-model.ts';
import { deriveBrowserState } from './derive-browser-state.ts';

/**
 * Browser session for one address bar and map.
 * Views subscribe and dispatch. They do not decode URLs or own playback rules.
 */
export function createBrowserSession(map: TrailmarkMapPort): TrailmarkBrowserSession {
  const model = createBrowserModel();
  const listeners = new Set<TrailmarkBrowserListener>();
  let removed = false;
  let pending: TrailmarkUrlEffect[] = [];

  const notify = (): void => {
    for (const listener of listeners) listener(deriveBrowserState(model, map));
  };

  return {
    getState() {
      assertOpen(removed);
      return deriveBrowserState(model, map);
    },
    subscribe(listener) {
      assertOpen(removed);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispatch(intent: TrailmarkBrowserIntent) {
      assertOpen(removed);
      model.effects = [];
      applyBrowserIntent(model, intent, map);
      pending = model.effects.slice();
      notify();
    },
    takeEffects() {
      assertOpen(removed);
      const effects = pending;
      pending = [];
      return effects;
    },
    remove() {
      if (removed) return;
      removed = true;
      listeners.clear();
      pending = [];
      model.effects = [];
    },
  };
}

function assertOpen(removed: boolean): void {
  if (removed) throw new Error('Trailmark browser session is removed');
}
