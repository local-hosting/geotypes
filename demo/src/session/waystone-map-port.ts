import { routeHex } from '../../../../waystone/src/core/utils/logistics/route-hex.ts';
import { coordinatesToH3, h3ResolutionFromZoom, h3ToCoordinates } from '@local-hosting/waystone/h3';
import { compactH3CellId, decodeTrail, expandH3CellId, isMapUrl, trailToUrl, type Trail, type Waypoint } from '../../../src/trail.ts';
import { mapCodecChoice, mapIconSeed } from '../codec-url.ts';
import type { TrailmarkMapPort } from '../types/browser-session.ts';

/** Zoom for a waypoint that carries no view hint. */
const DEFAULT_ZOOM = 12;

/** Waystone-backed map reads for the browser session. */
export const waystoneMapPort: TrailmarkMapPort = {
  isReplayUrl(url) {
    return isMapUrl(url);
  },
  codec(url) {
    return mapCodecChoice(url);
  },
  iconSeed(url) {
    return mapIconSeed(url);
  },
  color(seed) {
    return routeHex(seed).color;
  },
  frames(url) {
    const trail = decodeTrail(url);
    return trail.waypoints.map((point) => ({
      lng: point.position[0],
      lat: point.position[1],
      zoom: zoomOf(point),
      theme: trail.theme ?? 'light',
    }));
  },
  scope(url) {
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'map:' && parsed.pathname.length > 1 ? parsed.hostname : '';
    } catch {
      return '';
    }
  },
  cellCenter(cell) {
    if (!/^[0-9a-f]{1,15}$/i.test(cell)) return null;
    try {
      const [lat, lng] = h3ToCoordinates(expandH3CellId(cell));
      return { lat, lng };
    } catch {
      return null;
    }
  },
  cellAt(lat, lng, zoom) {
    try {
      return compactH3CellId(coordinatesToH3(h3ResolutionFromZoom(zoom))([lat, lng]));
    } catch {
      return '';
    }
  },
  themedUrl(url, theme) {
    if (theme !== 'light' && theme !== 'dark') return null;
    return withTrail(url, (trail) => (trail.theme === theme ? trail : { ...trail, theme }));
  },
  cameraUrl(url, camera, stop) {
    if (!Number.isFinite(camera.zoom) || camera.zoom < 0 || camera.zoom > 24) return null;
    if (stop != null && (!Number.isInteger(stop) || stop < 0)) return null;
    if (stop != null && (!Number.isFinite(camera.lat) || !Number.isFinite(camera.lng))) return null;
    return withTrail(url, (trail) => {
      const points = trail.waypoints;
      if (stop != null && stop >= points.length) return trail;
      if (points.every((point, index) => sameCamera(point, camera, stop === index))) return trail;
      const waypoints = points.map((point, index): Waypoint => ({
        ...point,
        position: stop === index ? [camera.lng, camera.lat] : point.position,
        view: { ...point.view, zoom: camera.zoom },
      }));
      return { ...trail, waypoints };
    });
  },
};

function zoomOf(point: Waypoint): number {
  return point.view?.zoom ?? DEFAULT_ZOOM;
}

function sameCamera(point: Waypoint, camera: { lat: number; lng: number; zoom: number }, moveCenter: boolean): boolean {
  const zoom = Math.round(zoomOf(point) * 1000) === Math.round(camera.zoom * 1000);
  if (!moveCenter) return zoom;
  const lng = Math.round(point.position[0] * 1e5) === Math.round(camera.lng * 1e5);
  const lat = Math.round(point.position[1] * 1e5) === Math.round(camera.lat * 1e5);
  return zoom && lng && lat;
}

function withTrail(url: string, edit: (trail: Trail) => Trail): string | null {
  try {
    const trail = decodeTrail(url);
    if (trail.waypoints.length === 0) return null;
    const next = edit(trail);
    return next === trail ? url.trim() : trailToUrl(next);
  } catch {
    return null;
  }
}
