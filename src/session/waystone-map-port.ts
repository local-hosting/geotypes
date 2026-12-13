import { routeHex } from '../../../waystone/src/core/utils/logistics/route-hex.ts';
import { decodeMapReplayPlayback, isMapReplayUrl } from '../../../waystone/src/core/utils/replay/index.ts';
import { expandH3CellId } from '../../../waystone/src/h3/src/cell/cell-id.ts';
import { h3ToCoordinates } from '../../../waystone/src/h3/src/geometry/core.ts';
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
};
