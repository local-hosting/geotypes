import { routeHex } from '../../../waystone/src/core/utils/logistics/route-hex.ts';
import { decodeMapReplayPlayback, isMapReplayUrl } from '../../../waystone/src/core/utils/replay/index.ts';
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
    }));
  },
};
