import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ringSegments } from './go-ring.ts';

describe('go ring', () => {
  it('draws one closed ring for a single hop', () => {
    const [segment] = ringSegments(1, 0);
    assert.equal(segment?.value, '');
    assert.match(segment?.track ?? '', /^M .+ A 11 11 0 1 1 .+ A 11 11 0 1 1 .+$/);
  });

  it('splits the ring into one arc per route and fills them in order', () => {
    const empty = ringSegments(3, 0);
    assert.equal(empty.length, 3);
    assert.deepEqual(empty.map((segment) => segment.value), ['', '', '']);

    const midway = ringSegments(3, 0.5);
    assert.equal(midway[0]?.value, midway[0]?.track);
    assert.notEqual(midway[1]?.value, '');
    assert.notEqual(midway[1]?.value, midway[1]?.track);
    assert.equal(midway[2]?.value, '');

    const done = ringSegments(3, 1);
    assert.equal(done.every((segment) => segment.value === segment.track), true);
  });
});
