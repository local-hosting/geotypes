import { encodeMapReplayTrack, toMapUrl } from '../../../waystone/src/core/utils/replay/index.ts';
import { stumbleStops } from './stumble-route.ts';

/** A short cruise the address bar can open immediately. */
export function sampleMapUrl(): string {
  const frames = [
    frame(0, [-74.006, 40.7128], 12),
    frame(800, [-73.99, 40.73], 13),
    frame(1600, [-73.965, 40.782], 13),
    frame(2400, [-73.973, 40.764], 14),
  ];
  return toMapUrl(encodeMapReplayTrack({ version: 1, mapId: 'trailmark', frames }), frames);
}

/** A new map link. Each call walks a different place, so the address-bar mark changes with it. */
export function stumbleMapUrl(random: () => number = Math.random): string {
  const frames = stumbleStops(random).map((stop, index) => (
    frame(index * 800, [stop.lng, stop.lat], stop.zoom, stop.theme)
  ));
  return toMapUrl(encodeMapReplayTrack({ version: 1, mapId: 'trailmark', frames }), frames);
}

function frame(at: number, center: [number, number], zoom: number, theme = 'light') {
  return {
    at,
    camera: { center, zoom, pitch: 0, bearing: 0 },
    viewport: null,
    selection: null,
    layers: {},
    theme,
  };
}
