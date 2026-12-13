import { describe, expect, it } from 'vitest';

import { decodeLegacyCode, encodeMapReplayTrack, readMapReplayTrack } from '../../../src/trail/legacy/frames.js';
import { encodeMapReplayPath } from '../../../src/trail/legacy/h3-path.js';

function steadyTrack() {
  const frames = Array.from({ length: 12 }, (_, index) => ({
    at: index * 650,
    camera: {
      center: [-118.2437 - index * 0.04, 34.0522 + index * 0.06] as [number, number],
      zoom: 8.4,
      pitch: 48,
      bearing: -58.4,
      at: index * 650,
    },
    viewport: { west: -119, south: 33, east: -117, north: 35 },
    selection: null,
    layers: { places: { id: 'places', visible: true } },
    theme: 'light',
  }));
  return readMapReplayTrack({ version: 1, mapId: 'demo', frames });
}

function gapsOf(frames: readonly { at: number }[]): number[] {
  return frames.slice(1).map((frame, index) => frame.at - frames[index]!.at);
}

describe('wsr3 h3 cell walk', () => {
  it('encodes a steady camera path as a shorter h3 cell walk', () => {
    const track = steadyTrack();
    const path = encodeMapReplayPath(track);
    const snapshot = encodeMapReplayTrack(track);
    expect(path?.startsWith('wsr3.')).toBe(true);
    expect(path!.length).toBeLessThan(snapshot.length);
    const decoded = decodeLegacyCode(path!);
    expect(decoded.mapId).toBe('demo');
    expect(decoded.frames.length).toBeGreaterThan(1);
    expect(decoded.frames[0]!.camera.zoom).toBeCloseTo(8.4, 2);
    expect(decoded.frames[0]!.camera.pitch).toBeCloseTo(48, 1);
    expect(decoded.frames[0]!.camera.bearing).toBeCloseTo(-58.4, 1);
    expect(decoded.frames[0]!.layers).toEqual({ places: { id: 'places', visible: true } });
    expect(decoded.frames[0]!.viewport).toBeNull();
    const lats = decoded.frames.map((frame) => frame.camera.center[1]);
    expect(lats[lats.length - 1]).toBeGreaterThan(lats[0]!);
    expect(decoded.frames[decoded.frames.length - 1]!.at).toBeGreaterThan(6000);
    expect(decoded.ease).toBe('smooth');
  });

  it('eases the opening and arrival, and keeps linear pacing flatter', () => {
    const track = steadyTrack();
    const gaps = gapsOf(decodeLegacyCode(encodeMapReplayPath(track)!).frames);
    const cruise = gaps[Math.floor(gaps.length / 2)] ?? 0;
    expect(gaps[0]).toBeGreaterThan(cruise);
    expect(gaps[gaps.length - 1]).toBeGreaterThan(cruise);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(50);
    const linear = decodeLegacyCode(encodeMapReplayPath({ ...track, ease: 'linear' })!);
    const linearGaps = gapsOf(linear.frames);
    expect(linear.ease).toBe('linear');
    expect(Math.max(...linearGaps) - Math.min(...linearGaps)).toBeLessThan(Math.max(...gaps) - Math.min(...gaps));
  });

  it('declines a path whose zoom changes, and rejects a bad token', () => {
    const track = steadyTrack();
    expect(encodeMapReplayPath({
      ...track,
      frames: track.frames.map((frame, index) => ({
        ...frame,
        camera: { ...frame.camera, zoom: frame.camera.zoom + index },
      })),
    })).toBeNull();
    expect(() => decodeLegacyCode('wsr3.%%%')).toThrow('Replay playback encoding is invalid');
  });
});
