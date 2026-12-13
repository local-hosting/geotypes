import { encodeMapReplayTrack, toMapUrl } from '../../waystone/src/core/utils/replay/index.ts';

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

function frame(at: number, center: [number, number], zoom: number) {
  return {
    at,
    camera: { center, zoom, pitch: 0, bearing: 0 },
    viewport: null,
    selection: null,
    layers: {},
    theme: 'light',
  };
}
