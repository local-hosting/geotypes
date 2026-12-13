/**
 * `trail1.` trail token: varint fields, positions as deltas from the previous waypoint.
 * lng/lat × 1e6, zoom × 100, pitch/bearing × 10. Geotypes travel as catalog acronyms.
 */

import { acronymToSlug, slugToAcronym } from '../generated/acronyms.js';
import { TRAIL_VERSION, type Trail, type TrailEase, type Waypoint } from '../types/trail.js';
import {
  type ByteCursor,
  decodeBase64Url,
  encodeBase64Url,
  readSigned,
  readText,
  readVarint,
  writeSigned,
  writeText,
  writeVarint,
} from './bytes.js';

export const TRAIL_PREFIX = 'trail1.';

const EASES: readonly TrailEase[] = ['smooth', 'linear', 'in', 'out'];
const POSITION_SCALE = 1e6;
const ZOOM_SCALE = 100;
const ANGLE_SCALE = 10;

const HAS_ID = 1;
const HAS_EASE = 2;
const HAS_THEME = 4;

const AT = 1;
const ACRONYM = 2;
const SLUG = 4;
const LABEL = 8;
const ZOOM = 16;
const PITCH = 32;
const BEARING = 64;
const PROPS = 128;

/** Bytes of a trail token without the prefix: what a radio frame or QR code carries. */
export function encodeTrailPayload(trail: Trail): Uint8Array {
  const out: number[] = [];
  writeVarint(out, TRAIL_VERSION);
  writeVarint(out, (trail.id ? HAS_ID : 0) | (trail.ease ? HAS_EASE : 0) | (trail.theme ? HAS_THEME : 0));
  if (trail.id) writeText(out, trail.id);
  if (trail.ease) writeVarint(out, EASES.indexOf(trail.ease));
  if (trail.theme) writeText(out, trail.theme);
  writeVarint(out, trail.waypoints.length);
  const last = { lng: 0, lat: 0, at: 0 };
  for (const point of trail.waypoints) writeWaypoint(out, point, last);
  return Uint8Array.from(out);
}

export function decodeTrailPayload(bytes: Uint8Array): Omit<Trail, 'version'> & { version: number } {
  const cursor = { offset: 0 };
  const version = readVarint(bytes, cursor);
  const header = readVarint(bytes, cursor);
  const id = header & HAS_ID ? readText(bytes, cursor) : '';
  const ease = header & HAS_EASE ? EASES[readVarint(bytes, cursor)] : undefined;
  const theme = header & HAS_THEME ? readText(bytes, cursor) : undefined;
  const count = readVarint(bytes, cursor);
  const last = { lng: 0, lat: 0, at: 0 };
  const waypoints = Array.from({ length: count }, () => readWaypoint(bytes, cursor, last));
  if (cursor.offset !== bytes.length) throw new Error('trailing bytes after trail');
  return { version, id, waypoints, ...(ease ? { ease } : {}), ...(theme ? { theme } : {}) };
}

export function encodeTrailToken(trail: Trail): string {
  return TRAIL_PREFIX + encodeBase64Url(encodeTrailPayload(trail));
}

export function decodeTrailToken(code: string): ReturnType<typeof decodeTrailPayload> {
  return decodeTrailPayload(decodeBase64Url(code.slice(TRAIL_PREFIX.length)));
}

type Last = { lng: number; lat: number; at: number };

function writeWaypoint(out: number[], point: Waypoint, last: Last): void {
  const acronym = point.geotype ? slugToAcronym(point.geotype) : null;
  const view = point.view ?? {};
  const mask = (point.at !== undefined ? AT : 0)
    | (acronym ? ACRONYM : point.geotype ? SLUG : 0)
    | (point.label ? LABEL : 0)
    | (view.zoom !== undefined ? ZOOM : 0)
    | (view.pitch !== undefined ? PITCH : 0)
    | (view.bearing !== undefined ? BEARING : 0)
    | (point.props && Object.keys(point.props).length > 0 ? PROPS : 0);
  writeVarint(out, mask);
  const lng = Math.round(point.position[0] * POSITION_SCALE);
  const lat = Math.round(point.position[1] * POSITION_SCALE);
  writeSigned(out, lng - last.lng);
  writeSigned(out, lat - last.lat);
  Object.assign(last, { lng, lat });
  if (point.at !== undefined) {
    const at = Math.round(point.at);
    writeVarint(out, at - last.at);
    last.at = at;
  }
  if (mask & (ACRONYM | SLUG)) writeText(out, acronym ?? point.geotype ?? '');
  if (point.label) writeText(out, point.label);
  if (view.zoom !== undefined) writeVarint(out, Math.round(view.zoom * ZOOM_SCALE));
  if (view.pitch !== undefined) writeVarint(out, Math.round(view.pitch * ANGLE_SCALE));
  if (view.bearing !== undefined) writeSigned(out, Math.round(view.bearing * ANGLE_SCALE));
  if (mask & PROPS) writeText(out, JSON.stringify(point.props));
}

function readWaypoint(bytes: Uint8Array, cursor: ByteCursor, last: Last): Waypoint {
  const mask = readVarint(bytes, cursor);
  last.lng += readSigned(bytes, cursor);
  last.lat += readSigned(bytes, cursor);
  const point: Waypoint = { position: [last.lng / POSITION_SCALE, last.lat / POSITION_SCALE] };
  if (mask & AT) {
    last.at += readVarint(bytes, cursor);
    point.at = last.at;
  }
  if (mask & ACRONYM) point.geotype = acronymToSlug(readText(bytes, cursor)) ?? undefined;
  if (mask & SLUG) point.geotype = readText(bytes, cursor);
  if (mask & LABEL) point.label = readText(bytes, cursor);
  if (mask & (ZOOM | PITCH | BEARING)) {
    point.view = {};
    if (mask & ZOOM) point.view.zoom = readVarint(bytes, cursor) / ZOOM_SCALE;
    if (mask & PITCH) point.view.pitch = readVarint(bytes, cursor) / ANGLE_SCALE;
    if (mask & BEARING) point.view.bearing = readSigned(bytes, cursor) / ANGLE_SCALE;
  }
  if (mask & PROPS) point.props = JSON.parse(readText(bytes, cursor)) as Record<string, unknown>;
  return point;
}
