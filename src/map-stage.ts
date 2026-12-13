import { decodeMapReplayPlayback, isMapReplayUrl } from '../../waystone/src/core/utils/replay/index.ts';
import { routeHex } from '../../waystone/src/core/utils/logistics/route-hex.ts';
import { mapIconSeed } from './codec-url.ts';
import { mapUrlEvents, publishPlayback, type MapUrlDetail } from './url-events.ts';

type WayMap = HTMLElement & {
  flyTo: (lat: number, lng: number, zoom?: number) => void;
};

type WayRoute = HTMLElement & {
  points: string;
  color: string;
  width: number;
};

type Frame = {
  camera: { center: [number, number]; zoom: number };
};

export function bindMapStage(browser: HTMLElement): void {
  const map = browser.querySelector('#trailmark-map');
  const status = browser.querySelector('#trailmark-status');
  if (!(map instanceof HTMLElement) || !status) return;
  const stage = map as WayMap;
  let timer = 0;
  let frame = 0;
  const stepMs = 900;

  const onUrl = (event: Event) => {
    const url = (event as CustomEvent<MapUrlDetail>).detail.url.trim();
    if (!isMapReplayUrl(url)) {
      stopPlayback(true);
      status.textContent = url ? 'Not a map URL' : '';
      return;
    }
    try {
      showTrack(stage, decodeMapReplayPlayback(url).frames as Frame[], routeHex(mapIconSeed(url)).color);
      status.textContent = '';
    } catch {
      stopPlayback(true);
      status.textContent = 'Map URL could not be opened';
    }
  };

  browser.addEventListener(mapUrlEvents.change, onUrl);
  browser.addEventListener(mapUrlEvents.submit, onUrl);

  function stopPlayback(settle: boolean): void {
    window.clearInterval(timer);
    window.cancelAnimationFrame(frame);
    if (settle) publishPlayback(null, browser);
  }

  function showTrack(host: WayMap, frames: Frame[], color: string) {
    stopPlayback(frames.length === 0);
    if (frames.length === 0) return;
    const line = frames.map((step) => step.camera.center);
    paintRoute(host, line, color);
    let index = 0;
    const step = () => {
      const next = frames[index];
      if (!next) {
        window.clearInterval(timer);
        return;
      }
      host.flyTo(next.camera.center[1], next.camera.center[0], next.camera.zoom);
      index += 1;
    };
    const parts = Math.max(1, frames.length - 1);
    const started = performance.now();
    const span = parts * stepMs;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / span);
      const shown = progress >= 1 ? frames.length - 1 : Math.min(frames.length - 1, Math.floor(progress * parts));
      publishPlayback(progress >= 1 ? null : progress, browser, parts, shown);
      if (progress < 1) frame = window.requestAnimationFrame(tick);
    };
    step();
    frame = window.requestAnimationFrame(tick);
    timer = window.setInterval(step, stepMs);
  }
}

function paintRoute(host: HTMLElement, line: [number, number][], color: string): void {
  const existing = host.querySelector('#trailmark-route');
  const route = existing instanceof HTMLElement ? existing as WayRoute : document.createElement('ws-route') as WayRoute;
  route.id = 'trailmark-route';
  route.color = color;
  route.width = 6;
  route.points = JSON.stringify(line);
  if (!route.isConnected) host.append(route);
}
