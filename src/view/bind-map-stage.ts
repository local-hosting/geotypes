import type { TrailmarkBrowserSession, TrailmarkBrowserState } from '../types/browser-session.ts';
import { publishPlayback } from './url-events.ts';

type WayMap = HTMLElement & {
  flyTo: (lat: number, lng: number, zoom?: number) => void;
  setTheme?: (name: 'light' | 'dark') => void;
};

type WayRoute = HTMLElement & {
  points: string;
  color: string;
  width: number;
};

export type MapStage = {
  remove: () => void;
};

/** Paint the map from session state and run the playback clock. */
export function bindMapStage(browser: HTMLElement, session: TrailmarkBrowserSession): MapStage {
  const map = browser.querySelector('#trailmark-map');
  const status = browser.querySelector('#trailmark-status');
  if (!(map instanceof HTMLElement) || !status) {
    return { remove() {} };
  }
  const stage = map as WayMap;
  let drawn = '';
  let theme = '';
  let generation = 0;
  let playbackKey = '';
  let activeRun = -1;
  let timer = 0;
  let frame = 0;

  const paint = (): void => {
    const state = session.getState();
    status.textContent = state.status;
    paintRoute(stage, state, drawn);
    drawn = routeKey(state);
    if ((state.theme === 'light' || state.theme === 'dark') && state.theme !== theme) {
      theme = state.theme;
      stage.setTheme?.(state.theme);
    }
    if (state.camera && state.camera.generation !== generation) {
      generation = state.camera.generation;
      stage.flyTo(state.camera.lat, state.camera.lng, state.camera.zoom);
    }
    publishPlaybackChange(browser, state, playbackKey);
    playbackKey = playbackStamp(state);
    syncClock(state);
  };

  const syncClock = (state: TrailmarkBrowserState): void => {
    if (!state.playback.running) {
      activeRun = state.playback.run;
      stopClock();
      return;
    }
    if (state.playback.run === activeRun && timer !== 0) return;
    activeRun = state.playback.run;
    startClock(state.playback.run, state.playback.stepMs);
  };

  const startClock = (runId: number, stepMs: number): void => {
    stopClock();
    timer = window.setInterval(() => {
      if (session.getState().playback.run !== runId) return;
      session.dispatch({ type: 'playback.step' });
    }, stepMs);
    const tick = (now: number): void => {
      if (session.getState().playback.run !== runId) return;
      session.dispatch({ type: 'playback.clock', now });
      const playback = session.getState().playback;
      if (playback.running && playback.run === runId) frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
  };

  const stopClock = (): void => {
    window.clearInterval(timer);
    window.cancelAnimationFrame(frame);
    timer = 0;
    frame = 0;
  };

  const unsubscribe = session.subscribe(paint);
  paint();

  return {
    remove() {
      unsubscribe();
      stopClock();
    },
  };
}

function routeKey(state: TrailmarkBrowserState): string {
  if (!state.route) return '';
  return `${state.route.color}:${JSON.stringify(state.route.points)}`;
}

function paintRoute(host: WayMap, state: TrailmarkBrowserState, previous: string): void {
  const next = routeKey(state);
  if (!state.route || next === previous) return;
  const existing = host.querySelector('#trailmark-route');
  const route = existing instanceof HTMLElement ? existing as WayRoute : document.createElement('ws-route') as WayRoute;
  route.id = 'trailmark-route';
  route.color = state.route.color;
  route.width = 6;
  route.points = JSON.stringify(state.route.points);
  if (!route.isConnected) host.append(route);
}

function playbackStamp(state: TrailmarkBrowserState): string {
  const playback = state.playback;
  return `${playback.progress}:${playback.parts}:${playback.index}`;
}

function publishPlaybackChange(browser: HTMLElement, state: TrailmarkBrowserState, previous: string): void {
  const next = playbackStamp(state);
  if (next === previous) return;
  if (previous === '' && state.playback.progress == null) return;
  publishPlayback(state.playback.progress, browser, state.playback.parts, state.playback.index);
}
