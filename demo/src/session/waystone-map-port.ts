import { routeHex } from '../../../../waystone/src/core/utils/logistics/route-hex.ts';
import { decodeMapReplayPlayback, encodeMapReplayPacked, encodeMapReplayTrack, isMapReplayUrl, replayEncodingFromMapUrl, toMapUrl } from '../../../../waystone/src/core/utils/replay/index.ts';
import { compactH3CellId, expandH3CellId } from '../../../../waystone/src/h3/src/cell/cell-id.ts';
import { coordinatesToH3, h3ToCoordinates } from '../../../../waystone/src/h3/src/geometry/core.ts';
import { h3ResolutionFromZoom } from '../../../../waystone/src/h3/src/geometry/resolution-from-zoom.ts';
import { mapCodecChoice, mapIconSeed } from '../codec-url.ts';
import type { TrailmarkMapPort } from '../types/browser-session.ts';

/** Waystone-backed map reads for the browser session. */
export const waystoneMapPort: TrailmarkMapPort = {
  isReplayUrl(url) {
    return isMapReplayUrl(url);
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
    return decodeMapReplayPlayback(url).frames.map((frame) => ({
      lng: frame.camera.center[0],
      lat: frame.camera.center[1],
      zoom: frame.camera.zoom,
      theme: frame.theme,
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
    return withFrames(url, (frames) => {
      if (frames.every((frame) => frame.theme === theme)) return frames;
      return frames.map((frame) => ({ ...frame, theme }));
    });
  },
  cameraUrl(url, camera, stop) {
    if (!Number.isFinite(camera.zoom) || camera.zoom < 0 || camera.zoom > 24) return null;
    if (stop != null && (!Number.isInteger(stop) || stop < 0)) return null;
    if (stop != null && (!Number.isFinite(camera.lat) || !Number.isFinite(camera.lng))) return null;
    return withFrames(url, (frames) => {
      if (stop != null && stop >= frames.length) return frames;
      if (frames.every((frame, index) => sameCamera(frame, camera, stop === index))) return frames;
      return frames.map((frame, index) => {
        const center = stop === index ? [camera.lng, camera.lat] as [number, number] : frame.camera.center;
        return { ...frame, camera: { ...frame.camera, center, zoom: camera.zoom } };
      });
    });
  },
};

type ReplayFrames = ReturnType<typeof decodeMapReplayPlayback>['frames'];

function sameCamera(
  frame: ReplayFrames[number],
  camera: { lat: number; lng: number; zoom: number },
  moveCenter: boolean,
): boolean {
  const zoom = Math.round(frame.camera.zoom * 1000) === Math.round(camera.zoom * 1000);
  if (!moveCenter) return zoom;
  const lng = Math.round(frame.camera.center[0] * 1e5) === Math.round(camera.lng * 1e5);
  const lat = Math.round(frame.camera.center[1] * 1e5) === Math.round(camera.lat * 1e5);
  return zoom && lng && lat;
}

function withFrames(url: string, edit: (frames: ReplayFrames) => ReplayFrames): string | null {
  try {
    const track = decodeMapReplayPlayback(url);
    if (track.frames.length === 0) return null;
    const frames = edit(track.frames);
    if (frames === track.frames) return url.trim();
    const next = { ...track, frames };
    const code = replayEncodingFromMapUrl(url).code;
    const encoding = code.startsWith('wsr4.') ? encodeMapReplayPacked(next) : encodeMapReplayTrack(next);
    return toMapUrl(encoding, frames);
  } catch {
    return null;
  }
}
