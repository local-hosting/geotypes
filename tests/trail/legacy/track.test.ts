import { describe, expect, it } from 'vitest';

import {
  decodeLegacyCode,
  encodeMapReplayTrack,
  readMapReplayTrack,
  serializeMapReplayTrack,
} from '../../../src/trail/legacy/frames.js';
import { encodeMapReplayPacked } from '../../../src/trail/legacy/packed.js';

describe('map replay track encoding', () => {
  it('packs steps into a smaller binary track and still reads the json encoding', () => {
    const track = readMapReplayTrack({
      version: 1,
      mapId: 'demo',
      frames: [
        {
          at: 1000,
          camera: { center: [-74.006, 40.7128], zoom: 12, pitch: 45, bearing: -20, at: 1000 },
          viewport: { west: -75, south: 40, east: -73, north: 41 },
          selection: {
            id: 'harbor',
            kind: 'place',
            coordinates: [-74, 40.7],
            properties: { name: 'Harbor' },
          },
          layers: { places: { id: 'places', visible: false, type: 'symbol' } },
          theme: 'dark',
        },
        {
          at: 1800,
          camera: { center: [-73.9, 40.8], zoom: 13, pitch: 45, bearing: -20, at: 1800 },
          viewport: null,
          selection: null,
          layers: {},
          theme: 'dark',
        },
      ],
    });
    const encoded = encodeMapReplayTrack(track);
    const json = serializeMapReplayTrack(track);
    expect(encoded.startsWith('wsr2.')).toBe(true);
    expect(encoded.length).toBeLessThan(json.length);
    expect(decodeLegacyCode(encoded)).toEqual(track);
    const legacy = `wsr1.${btoa(json).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')}`;
    expect(decodeLegacyCode(legacy)).toEqual(track);

    const packed = encodeMapReplayPacked(track);
    const decoded = decodeLegacyCode(packed);
    expect(packed.startsWith('wsr4.')).toBe(true);
    expect(decoded.frames[0]?.selection).toEqual(track.frames[0]?.selection);
    expect(decoded.frames[0]?.layers).toEqual(track.frames[0]?.layers);
    expect(decoded.frames[0]?.camera.zoom).toBe(12);
    expect(decoded.frames[1]?.viewport).toBeNull();
    expect(decoded.frames[0]?.viewport?.west).toBeCloseTo(-75, 5);
  });
});
