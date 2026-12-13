import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isLand, landPoint } from './land-masses.ts';
import { stumbleStops } from './stumble-route.ts';

describe('stumble route', () => {
  it('walks one stop when the roll stays low', () => {
    const stops = stumbleStops(() => 0);
    const origin = landPoint(0);
    assert.equal(stops.length, 1);
    assert.equal(stops[0]?.theme, 'light');
    assert.equal(stops[0]?.zoom, 12);
    assert.equal(stops[0]?.lat, origin.lat);
    assert.equal(stops[0]?.lng, origin.lng);
    assert.equal(isLand(origin.lng, origin.lat), true);
  });

  it('walks several distinct stops from the middle of the roll', () => {
    const stops = stumbleStops(() => 0.5);
    assert.equal(stops.length, 4);
    assert.equal(stops[0]?.theme, 'dark');
    assert.equal(new Set(stops.map((stop) => `${stop.lng},${stop.lat}`)).size, stops.length);
    for (const stop of stops) {
      assert.equal(isLand(stop.lng, stop.lat), true);
      assert.ok(stop.lat >= -60 && stop.lat <= 60);
      assert.ok(stop.lng >= -180 && stop.lng < 180);
      assert.equal(stop.zoom, stops[0]?.zoom);
      assert.equal(stop.theme, 'dark');
    }
  });

  it('stays off the ocean', () => {
    assert.equal(isLand(0, 0), false);
    assert.equal(isLand(-150, 0), false);
    assert.equal(isLand(-30, 40), false);
    assert.equal(isLand(2.35, 48.86), true);
    assert.equal(isLand(-98.5, 39), true);
    for (let seed = 0; seed < 40; seed += 1) {
      for (const stop of stumbleStops(roll(seed))) {
        assert.equal(isLand(stop.lng, stop.lat), true, `${stop.lng},${stop.lat}`);
      }
    }
  });

  it('repeats a route when the random sequence repeats', () => {
    const values = [0.2, 0.8, 0.1, 0.4, 0.6, 0.3, 0.9, 0.15, 0.55, 0.25, 0.7, 0.35, 0.45, 0.65];
    const random = sequence(values);
    const again = sequence(values);
    assert.deepEqual(stumbleStops(random), stumbleStops(again));
  });
});

function roll(seed: number): () => number {
  let state = seed + 1;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function sequence(values: number[]): () => number {
  let index = 0;
  return () => {
    const value = values[index] ?? 0;
    index += 1;
    return value;
  };
}
