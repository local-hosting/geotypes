import { describe, expect, it } from 'vitest';

import { createTrail, decodeTrail, encodeTrail, trailFromBytes, trailToBytes, trailToUrl } from '../../src/trail.js';

const INVALID = 'Map link encoding is invalid';

describe('trail links', () => {
  it('decodes a bare tm1 code and a map:// url to the same trail', () => {
    const trail = createTrail([[-74.006, 40.7128], [-73.99, 40.73]], { id: 'demo', stepMs: 800 });
    const code = encodeTrail(trail);
    expect(code.startsWith('tm1.')).toBe(true);
    expect(decodeTrail(code)).toEqual(trail);
    expect(decodeTrail(trailToUrl(trail))).toEqual(trail);
  });

  it('rejects the retired camera codecs', () => {
    expect(() => decodeTrail('wsr5.abc')).toThrow(INVALID);
    expect(() => decodeTrail('map://replay/trail.abc')).toThrow(INVALID);
    const trail = createTrail([[-74.006, 40.7128]], { id: 'demo' });
    const token = trailToUrl(trail).slice('map://'.length).split('/')[1] ?? '';
    const bytes = Uint8Array.from(atob(token.replace(/-/g, '+').replace(/_/g, '/')), (char) => char.charCodeAt(0));
    bytes[0] = 5;
    const retired = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
    expect(() => decodeTrail(`map://ny.us/${retired}`)).toThrow(INVALID);
  });

  it('round-trips radio bytes and rejects other codecs', () => {
    const trail = createTrail({ position: [10, 20], label: 'Camp' }, { id: 'lora' });
    const bytes = trailToBytes(trail);
    expect(bytes[0]).toBe(1);
    expect(trailFromBytes(bytes)).toEqual(trail);
    expect(() => trailFromBytes(new Uint8Array([4, ...bytes.subarray(1)]))).toThrow(INVALID);
    expect(() => decodeTrail('tm1.%%%')).toThrow(INVALID);
    expect(() => decodeTrail('trail1.abc')).toThrow(INVALID);
  });
});
