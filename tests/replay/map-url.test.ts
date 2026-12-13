import { describe, expect, it } from 'vitest';

import { decodeMapReplayPlayback, encodeMapReplayTrack, readMapReplayTrack, toMapUrl } from '../../src/replay.js';

describe('map:// urls', () => {
  it('reads a map:// url as the same track', () => {
    const track = readMapReplayTrack({
      version: 1,
      mapId: 'demo',
      frames: [{
        at: 0,
        camera: { center: [-74.006, 40.7128], zoom: 11, pitch: 0, bearing: 0 },
        viewport: null,
        selection: null,
        layers: {},
        theme: 'light',
      }],
    });
    const encoded = encodeMapReplayTrack(track);
    const url = toMapUrl(encoded, track.frames);
    expect(url.startsWith('map://ny.us/')).toBe(true);
    const token = url.slice('map://ny.us/'.length);
    expect(token.includes('/')).toBe(false);
    expect(() => decodeMapReplayPlayback(`map://ks.us/${token}`)).toThrow('Replay playback encoding is invalid');
    expect(decodeMapReplayPlayback(`map://us/ny/${token}`)).toEqual(decodeMapReplayPlayback(encoded));
    expect(token.length).toBeGreaterThan(0);
    expect(url.includes('wsr')).toBe(false);
    expect(decodeMapReplayPlayback(url)).toEqual(decodeMapReplayPlayback(encoded));
    expect(decodeMapReplayPlayback(`map://replay/${encoded}`)).toEqual(decodeMapReplayPlayback(encoded));
    expect(() => decodeMapReplayPlayback(`map://832a11/${token}`)).toThrow('Replay playback encoding is invalid');
    expect(() => decodeMapReplayPlayback('map://other/wsr2.abc')).toThrow('Replay playback encoding is invalid');
  });

  it('opens every scoped map:// url it writes', () => {
    const walks: [number, number][][] = [
      [[111.5, 52.5], [111.44768, 52.47132], [111.39612, 52.45436], [111.34065, 52.44911], [111.26837, 52.46225], [111.20574, 52.45879]],
      [[-99.5, 19.5], [-99.496, 19.48544], [-99.50136, 19.46572], [-99.51, 19.45544], [-99.52606, 19.44536]],
      [[14.5, -6.5], [14.52125, -6.47389]],
      [[33.5, -13.5], [33.47844, -13.52902], [33.47323, -13.57198]],
    ];
    for (const walk of walks) {
      for (const zoom of [12, 13, 14, 15]) {
        const frames = walk.map((center, index) => ({
          at: index * 800,
          camera: { center, zoom, pitch: 0, bearing: 0 },
          viewport: null,
          selection: null,
          layers: {},
          theme: 'light',
        }));
        const track = readMapReplayTrack({ version: 1, mapId: 'walk', frames });
        const url = toMapUrl(encodeMapReplayTrack(track), track.frames);
        expect(decodeMapReplayPlayback(url).frames.length, url).toBe(walk.length);
      }
    }
  });
});
