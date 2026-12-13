import { decodeTrail, isMapUrl, trailToBytes, trailToUrl } from '../../src/trail.ts';
import type { TrailmarkCodecChoice } from './types/browser-session.ts';

/** The trail link and its radio bytes. */
export function mapCodecChoice(url: string): TrailmarkCodecChoice | null {
  const text = url.trim();
  if (!isMapUrl(text)) return null;
  try {
    const trail = decodeTrail(text);
    return {
      active: isMapUrl(text) ? 'link' : null,
      link: trailToUrl(trail),
      binary: [...trailToBytes(trail)].map((byte) => byte.toString(16).padStart(2, '0')).join(''),
    };
  } catch {
    return null;
  }
}

/** Seed for the map mark. Every encoding of one trail shares the trail URL. */
export function mapIconSeed(url: string): string {
  return mapCodecChoice(url)?.link ?? url.trim();
}
