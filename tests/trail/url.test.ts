import { describe, expect, it } from 'vitest';

import { createTrail, decodeTrail, encodeTrail, isMapUrl, trailToUrl } from '../../src/trail.js';

const INVALID = 'Map link encoding is invalid';

describe('map:// urls', () => {
  it('reads a map:// url as the same trail', () => {
    const trail = createTrail({ position: [-74.006, 40.7128], view: { zoom: 11 } }, { id: 'demo', theme: 'light' });
    const code = encodeTrail(trail);
    const url = trailToUrl(trail);
    expect(url.startsWith('map://ny.us/')).toBe(true);
    expect(isMapUrl(url)).toBe(true);
    const token = url.slice('map://ny.us/'.length);
    expect(token.length).toBeGreaterThan(0);
    expect(token.includes('/')).toBe(false);
    expect(url.includes('trail')).toBe(false);
    expect(decodeTrail(url)).toEqual(decodeTrail(code));
    expect(decodeTrail(`map://us/ny/${token}`)).toEqual(decodeTrail(code));
    expect(decodeTrail(`map://replay/${code}`)).toEqual(decodeTrail(code));
    expect(() => decodeTrail(`map://ks.us/${token}`)).toThrow(INVALID);
    expect(() => decodeTrail(`map://832a11/${token}`)).toThrow(INVALID);
    expect(() => decodeTrail('map://other/trail1.abc')).toThrow(INVALID);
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
        const trail = createTrail(walk.map((position) => ({ position, view: { zoom } })), { id: 'walk' });
        const url = trailToUrl(trail);
        expect(decodeTrail(url).waypoints.length, url).toBe(walk.length);
      }
    }
  });
});
