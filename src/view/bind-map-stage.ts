import { geotypeForStop } from '../../../waystone/src/core/utils/logistics/stop-geotype.ts';
import type { TrailmarkBrowserSession, TrailmarkBrowserState } from '../types/browser-session.ts';
import { publishPlayback } from './url-events.ts';

type WayMap = HTMLElement & {
  flyTo: (lat: number, lng: number, zoom?: number) => void;
  jumpTo: (lat: number, lng: number, zoom?: number) => void;
  setBounds?: (
    bbox: [number, number, number, number],
    options?: { padding?: number; maxZoom?: number; duration?: number },
  ) => Promise<void>;
  setTheme?: (name: 'light' | 'dark') => void;
};

type WayRoute = HTMLElement & {
  points: string;
  color: string;
  width: number;
  marker: string;
  progress: number;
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
  let fitted = '';
  let theme = '';
  let generation = 0;
  let playbackKey = '';
  let activeRun = -1;
  let timer = 0;
  let frame = 0;

  const paint = (): void => {
    const state = session.getState();
    status.textContent = state.status;
    drawn = paintRoute(stage, state, drawn);
    if ((state.theme === 'light' || state.theme === 'dark') && state.theme !== theme) {
      theme = state.theme;
      stage.setTheme?.(state.theme);
    }
    if ((state.route?.points.length ?? 0) >= 2) {
      fitted = fitRoute(stage, state, fitted, (token) => {
        if (fitted === token) fitted = '';
      });
    } else {
      fitted = '';
      if (state.camera && state.camera.generation !== generation) {
        generation = state.camera.generation;
        const move = state.camera.motion === 'fly' ? stage.flyTo : stage.jumpTo;
        move.call(stage, state.camera.lat, state.camera.lng, state.camera.zoom);
      }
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

function paintRoute(host: WayMap, state: TrailmarkBrowserState, previous: string): string {
  const existing = host.querySelector('#trailmark-route');
  const points = state.route?.points ?? [];
  if (points.length === 0) {
    existing?.remove();
    return '';
  }
  if (points.length === 1) return paintPlace(host, state, previous, existing);
  return paintLine(host, state, previous, existing);
}

/** One coordinate is a marker. A route starts when a second stop appears. */
function paintPlace(
  host: WayMap,
  state: TrailmarkBrowserState,
  previous: string,
  existing: Element | null,
): string {
  const next = routeKey(state);
  const point = state.route?.points[0];
  if (!point) return previous;
  const place = existing instanceof HTMLElement && existing.tagName === 'WS-MARKER'
    ? existing
    : document.createElement('ws-marker');
  if (existing && existing !== place) existing.remove();
  if (next !== previous) {
    place.id = 'trailmark-route';
    place.setAttribute('lng', String(point[0]));
    place.setAttribute('lat', String(point[1]));
    place.setAttribute('color', state.route?.color ?? '');
    place.setAttribute('icon', geotypeForStop(0, 1).maki);
    if (!place.isConnected) host.append(place);
  }
  return next;
}

function paintLine(
  host: WayMap,
  state: TrailmarkBrowserState,
  previous: string,
  existing: Element | null,
): string {
  const next = routeKey(state);
  if (!state.route) return previous;
  const route = existing instanceof HTMLElement && existing.tagName === 'WS-ROUTE'
    ? existing as WayRoute
    : document.createElement('ws-route') as WayRoute;
  if (existing && existing !== route) existing.remove();
  if (next !== previous) {
    route.id = 'trailmark-route';
    route.color = state.route.color;
    route.width = 6;
    route.marker = '▲';
    route.points = JSON.stringify(state.route.points);
    if (!route.isConnected) host.append(route);
  }
  if (route.getAttribute('progress') !== String(state.route.progress)) route.progress = state.route.progress;
  return next;
}

/** Frame every stop. One stop has no span, so the camera visits it on its own. */
function fitRoute(
  stage: WayMap,
  state: TrailmarkBrowserState,
  previous: string,
  release: (token: string) => void,
): string {
  const next = routeKey(state);
  const points = state.route?.points;
  if (!points || points.length < 2 || next === previous || !stage.setBounds) return previous;
  const bbox = routeBounds(points);
  if (!bbox) return previous;
  void stage.setBounds(bbox, { padding: 48, maxZoom: 16, duration: 0 }).catch(() => release(next));
  return next;
}

function routeBounds(points: readonly [number, number][]): [number, number, number, number] | null {
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;
  for (const [lng, lat] of points) {
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) continue;
    minLng = Math.min(minLng, lng);
    minLat = Math.min(minLat, lat);
    maxLng = Math.max(maxLng, lng);
    maxLat = Math.max(maxLat, lat);
  }
  if (!Number.isFinite(minLng)) return null;
  const lngPad = minLng === maxLng ? 0.02 : 0;
  const latPad = minLat === maxLat ? 0.02 : 0;
  return [minLng - lngPad, minLat - latPad, maxLng + lngPad, maxLat + latPad];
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
