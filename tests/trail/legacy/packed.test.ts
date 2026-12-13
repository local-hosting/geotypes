import { describe, expect, it } from 'vitest';

import { decodeLegacyCode } from '../../../src/trail/legacy/frames.js';
import { encodeMapReplayPacked } from '../../../src/trail/legacy/packed.js';

describe('wsr4 packed encoding', () => {
  it('packs a long cruise into a shorter wsr4 string', () => {
    const source = 'wsr2.CAESBGRlbW8aJAiI8bC0pjQQg-zorAgYyMz-vgIgoIMBKIBLMM9LWgVsaWdodBoMCKABELuHiwEY3u0RGgwIoAEQraydARiVpwYaDAigARDjuoIBGLz3GhoMCKABEOTnBhjmn4MBGgsIoAEQ6IkHGLrHeRoLCKABEJG6cxjcl1oaCwigARCHunQYnKlZGgsIoAEQgYpbGIS2ZhoLCKABEM-_YRjU-F8aCwigARD_xH4Y9oNOGgsIoAEQy-B5GNTjVBoLCKABEK-WehikylMaCwigARC9qEIY2Kd2GgsIoAEQ_55gGNrfZhoLCKABENXGcRiKpVcaDAigARCB8IcBGKbBOxoLCKABEKvBZRiI-VYaCwigARDrgGsYpNJbGgsIoAEQv8g5GNTRdhoMCKABEJ2RGhjUr4ABGgsIoAEQnaYmGLKqfxoMCKABEKiSBBighoMBGgsIoAEQ3eolGIz3dxoMCKABEKGSlgEYvKsmGgwIoAEQmZCeARje_xMaDAigARDZ5pABGOWdCxoLCKABEO__bhj41kkaCwigARC3nFIY4q5xGgsIoAEQtfVRGJjHcRoLCKABEIuvTxiE5nIaCwigARCfo1MY-MNwGgsIoAEQraVLGLq9cxoLCKABENusTRjmh3MaCwigARCdgV0Y_rVnGgsIoAEQkapfGJbHYRoLCKABEPeTchi6tQgaCwigARCnl1wYv7c9GgsIoAEQt7F0GKrzSRoLCKABEIPCXxiStGQaCwigARCX4kIYhJRoGgsIoAEQz-0tGPLHAhoLCN4zEISjMxjr-woaJQirARCDozMY7PsKQhgIj5zD2ggQhpH40gIYy_q-wggg0vXq5QIaKQiBjxwQwbdrGJaqGiCrBEIYCO-W794IEPC07tECGOed3MEIIL6T4OgCGiAIlgsgzw9CGAj5oOvyCBC2i8HKAhjprsW4CCDklYL4Ag';
    const track = decodeLegacyCode(source);
    const encoded = encodeMapReplayPacked(track);
    expect(encoded.startsWith('wsr4.')).toBe(true);
    expect(encoded.length).toBeLessThan(source.length / 2);
    const decoded = decodeLegacyCode(encoded);
    expect(decoded.mapId).toBe('demo');
    expect(decoded.frames).toHaveLength(track.frames.length);
    decoded.frames.forEach((frame, index) => {
      const original = track.frames[index];
      expect(frame.at).toBe(original?.at);
      expect(frame.theme).toBe(original?.theme);
      expect(frame.camera.zoom).toBeCloseTo(original?.camera.zoom ?? 0, 3);
      expect(frame.camera.pitch).toBeCloseTo(original?.camera.pitch ?? 0, 2);
      expect(frame.camera.bearing).toBeCloseTo(original?.camera.bearing ?? 0, 2);
      expect(frame.camera.center[0]).toBeCloseTo(original?.camera.center[0] ?? 0, 5);
      expect(frame.camera.center[1]).toBeCloseTo(original?.camera.center[1] ?? 0, 5);
      if (original?.viewport) {
        expect(frame.viewport?.west).toBeCloseTo(original.viewport.west, 5);
        expect(frame.viewport?.north).toBeCloseTo(original.viewport.north, 5);
      } else {
        expect(frame.viewport).toBeNull();
      }
    });
    expect(() => decodeLegacyCode('wsr4.%%%')).toThrow('Replay playback encoding is invalid');
  });
});
