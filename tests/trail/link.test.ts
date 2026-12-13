import { describe, expect, it } from 'vitest';

import { encodeMapReplayTrack, readMapReplayTrack } from '../../src/trail/legacy/frames.js';
import { createTrail, decodeTrail, encodeTrail, trailFromBytes, trailToBytes, trailToUrl } from '../../src/trail.js';

const INVALID = 'Map link encoding is invalid';

describe('trail links', () => {
  it('decodes a bare wsr5 code and a map:// url to the same trail', () => {
    const trail = createTrail([[-74.006, 40.7128], [-73.99, 40.73]], { id: 'demo', stepMs: 800 });
    const code = encodeTrail(trail);
    expect(code.startsWith('wsr5.')).toBe(true);
    expect(decodeTrail(code)).toEqual(trail);
    expect(decodeTrail(trailToUrl(trail))).toEqual(trail);
  });

  it('opens older camera links as one waypoint per frame', () => {
    const track = readMapReplayTrack({
      version: 1,
      mapId: 'legacy',
      frames: [0, 900].map((at, index) => ({
        at,
        camera: { center: [-74 + index * 0.01, 40.7], zoom: 12, pitch: 30, bearing: 15 },
        viewport: null,
        selection: index === 0 ? { id: 'pier', kind: 'place', coordinates: [-74, 40.7], properties: { name: 'Pier' } } : null,
        layers: {},
        theme: 'dark',
      })),
    });
    const trail = decodeTrail(encodeMapReplayTrack(track));
    expect(trail).toMatchObject({ id: 'legacy', theme: 'dark' });
    expect(trail.waypoints).toHaveLength(2);
    expect(trail.waypoints[0]).toMatchObject({ at: 0, view: { zoom: 12, pitch: 30, bearing: 15 } });
    expect(trail.waypoints[0]?.props).toEqual({ selection: { id: 'pier', kind: 'place', coordinates: [-74, 40.7], properties: { name: 'Pier' } } });
    expect(trail.waypoints[1]?.props).toBeUndefined();
  });

  it('round-trips radio bytes and rejects other codecs', () => {
    const trail = createTrail({ position: [10, 20], label: 'Camp' }, { id: 'lora' });
    const bytes = trailToBytes(trail);
    expect(bytes[0]).toBe(5);
    expect(trailFromBytes(bytes)).toEqual(trail);
    expect(() => trailFromBytes(new Uint8Array([4, ...bytes.subarray(1)]))).toThrow(INVALID);
    expect(() => decodeTrail('wsr5.%%%')).toThrow(INVALID);
  });
});
