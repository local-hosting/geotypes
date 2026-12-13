/** Encode trails into `map://` links and read them back. */

import type { Trail } from '../types/trail.js';
import { TRAIL_PREFIX, decodeTrailPayload, decodeTrailToken, encodeTrailPayload, encodeTrailToken } from './codec.js';
import { scopeCellCovers, waypointsUseRegion } from './host.js';
import { readTrail } from './sources.js';
import { encodingFromMapUrl, invalidMapUrl, toMapUrl } from './url.js';

const TRAIL_CODEC = 1;

/** `trail1.` code for a trail. */
export function encodeTrail(trail: Trail): string {
  return encodeTrailToken(readTrail(trail));
}

/** `map://<host>/<token>` where the host names the region or H3 cell the waypoints share. */
export function trailToUrl(trail: Trail): string {
  const valid = readTrail(trail);
  return toMapUrl(encodeTrailToken(valid), valid.waypoints);
}

/** A trail from a `map://` link or a bare `trail1.` code. */
export function decodeTrail(input: string): Trail {
  const parsed = encodingFromMapUrl(input);
  let trail: Trail;
  try {
    if (!parsed.code.startsWith(TRAIL_PREFIX)) throw invalidMapUrl();
    trail = readTrail(decodeTrailToken(parsed.code));
  } catch {
    throw invalidMapUrl();
  }
  if (parsed.country && parsed.region && !waypointsUseRegion(parsed.country, parsed.region, trail.waypoints)) {
    throw invalidMapUrl();
  }
  if (parsed.scope && !scopeCellCovers(parsed.scope, trail.waypoints)) throw invalidMapUrl();
  return trail;
}

/** Codec byte then payload: the body a radio frame or QR code carries. */
export function trailToBytes(trail: Trail): Uint8Array {
  const payload = encodeTrailPayload(readTrail(trail));
  const bytes = new Uint8Array(payload.length + 1);
  bytes[0] = TRAIL_CODEC;
  bytes.set(payload, 1);
  return bytes;
}

export function trailFromBytes(bytes: Uint8Array): Trail {
  if (bytes[0] !== TRAIL_CODEC) throw invalidMapUrl();
  try {
    return readTrail(decodeTrailPayload(bytes.subarray(1)));
  } catch {
    throw invalidMapUrl();
  }
}
