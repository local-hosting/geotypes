import { describe, expect, it } from 'vitest';

import { decodeTrailPayload, encodeTrailPayload, encodeTrailToken } from '../../src/trail/codec.js';
import { readTrail } from '../../src/trail/sources.js';
import { TRAIL_VERSION, type Trail } from '../../src/types/trail.js';

const trail: Trail = {
  version: TRAIL_VERSION,
  id: 'stumble',
  ease: 'linear',
  theme: 'dark',
  waypoints: [
    { position: [-73.985428, 40.748817], at: 0, geotype: 'cafe', label: 'Corner', view: { zoom: 15.25, pitch: 45.5, bearing: -20.3 } },
    { position: [-73.98, 40.75], at: 1200, geotype: 'not-a-catalog-slug', props: { rating: 4, tags: ['late'] } },
    { position: [-73.97, 40.76] },
  ],
};

describe('wsr5 trail codec', () => {
  it('round-trips every waypoint field', () => {
    expect(readTrail(decodeTrailPayload(encodeTrailPayload(trail)))).toEqual(trail);
  });

  it('writes catalog geotypes as acronyms and keeps unknown slugs', () => {
    const json = JSON.stringify(trail);
    const bytes = encodeTrailPayload(trail);
    expect(bytes.length).toBeLessThan(json.length / 2);
    expect(new TextDecoder().decode(bytes)).toContain('FDC');
    expect(new TextDecoder().decode(bytes)).not.toContain('cafe');
  });

  it('starts tokens with the wsr5 prefix and rejects trailing bytes', () => {
    expect(encodeTrailToken(trail).startsWith('wsr5.')).toBe(true);
    const padded = new Uint8Array([...encodeTrailPayload(trail), 0]);
    expect(() => decodeTrailPayload(padded)).toThrow('trailing bytes');
  });
});
