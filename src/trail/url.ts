/**
 * A map link is `map://<region>.<country>/<token>`, as in `map://ny.us/…`.
 * The country is a domain country code such as `us` or `ca`.
 * Places without a local region keep a continent host (`na`, `eu`, …) and an H3 cell.
 * The token's first byte selects the codec: 1–4 are camera recordings, 5 is a waypoint trail.
 * Older links `map://<country>/<region>/<token>`, `map://<cell>/<token>`,
 * and `map://<continent>.<cell>/<token>` still open.
 */

import type { MapUrlEncoding, Waypoint } from '../types/trail.js';
import { decodeBase64Url, encodeBase64Url } from './bytes.js';
import { continentOf, hasRegion, outerScopeCell, regionForWaypoints } from './host.js';

const MAP_PREFIX = 'map://';
const CONTINENT_MARK = /^(af|as|eu|na|oc|sa)$/;
const CODE_PATTERN = /^wsr([1-5])\.(.+)$/;

/** Wrap a `wsrN.` code in a link whose host names where the waypoints are. */
export function toMapUrl(encoding: string, waypoints: readonly Waypoint[] = []): string {
  const code = encoding.trim();
  if (/^map:/i.test(code)) return code;
  const token = mapToken(code);
  const place = regionForWaypoints(waypoints);
  if (place) return `${MAP_PREFIX}${place.code}.${place.country}/${token}`;
  const scope = outerScopeCell(waypoints);
  const first = waypoints[0];
  if (!scope || !first) return `${MAP_PREFIX}${token}`;
  return `${MAP_PREFIX}${continentOf(first.position)}/${scope}/${token}`;
}

export function isMapUrl(value: string): boolean {
  const text = value.trim();
  if (!/^map:\/\//i.test(text)) return false;
  try {
    const url = new URL(text);
    if (url.protocol !== 'map:') return false;
    if (url.hostname === 'replay') return /^\/wsr[1-5]\./.test(url.pathname);
    if (url.pathname === '') return isToken(url.hostname);
    return readLocated(url) !== null;
  } catch {
    return false;
  }
}

export function encodingFromMapUrl(value: string): MapUrlEncoding {
  const text = value.trim();
  if (!/^map:/i.test(text)) return { code: text, scope: null, country: null, region: null };
  const url = readMapUrl(text);
  if (url.hostname === 'replay') {
    const code = decodeURIComponent(url.pathname.replace(/^\/+/, ''));
    if (!/^wsr[1-5]\./.test(code)) throw invalidMapUrl();
    return { code, scope: null, country: null, region: null };
  }
  if (url.pathname === '') return { code: codecFromToken(url.hostname), scope: null, country: null, region: null };
  const located = readLocated(url);
  if (!located) throw invalidMapUrl();
  return {
    code: codecFromToken(located.token),
    scope: located.cell,
    country: located.country,
    region: located.region,
  };
}

function readLocated(url: URL): { cell: string | null; country: string | null; region: string | null; token: string } | null {
  const segments = url.pathname.split('/').filter((part) => part.length > 0);
  if (segments.length === 2) {
    const [middle, token] = segments;
    if (middle && token && isToken(token)) {
      const code = middle.toLowerCase();
      if (hasRegion(url.hostname, code)) {
        return { cell: null, country: url.hostname, region: code, token };
      }
      if (CONTINENT_MARK.test(url.hostname) && isCell(middle)) {
        return { cell: middle, country: null, region: null, token };
      }
    }
  }
  const token = segments.length === 1 ? segments[0] : null;
  if (!token || !isToken(token)) return null;
  const domain = domainRegion(url.hostname);
  if (domain) return { cell: null, country: domain.country, region: domain.code, token };
  const dotted = dottedCell(url.hostname);
  if (dotted) return { cell: dotted, country: null, region: null, token };
  if (isCell(url.hostname)) return { cell: url.hostname, country: null, region: null, token };
  return null;
}

function domainRegion(hostname: string): { country: string; code: string } | null {
  const dot = hostname.lastIndexOf('.');
  if (dot <= 0) return null;
  const code = hostname.slice(0, dot);
  const country = hostname.slice(dot + 1);
  if (code.includes('.') || !hasRegion(country, code)) return null;
  return { country, code };
}

function dottedCell(hostname: string): string | null {
  const dot = hostname.indexOf('.');
  if (dot === -1) return null;
  const mark = hostname.slice(0, dot);
  const cell = hostname.slice(dot + 1);
  if (!CONTINENT_MARK.test(mark) || !isCell(cell)) return null;
  return cell;
}

function mapToken(encoding: string): string {
  const match = CODE_PATTERN.exec(encoding);
  const codec = match?.[1];
  const payload = match?.[2];
  if (!codec || !payload) throw invalidMapUrl();
  const body = decodeBase64Url(payload);
  const bytes = new Uint8Array(body.length + 1);
  bytes[0] = Number(codec);
  bytes.set(body, 1);
  return encodeBase64Url(bytes);
}

function codecFromToken(token: string): string {
  const bytes = decodeToken(token);
  const codec = bytes[0];
  if (bytes.length < 2 || codec === undefined || codec < 1 || codec > 5) throw invalidMapUrl();
  return `wsr${codec}.${encodeBase64Url(bytes.subarray(1))}`;
}

function readMapUrl(text: string): URL {
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    throw invalidMapUrl();
  }
  if (url.protocol !== 'map:') throw invalidMapUrl();
  return url;
}

function decodeToken(token: string): Uint8Array {
  if (!isToken(token)) throw invalidMapUrl();
  try {
    return decodeBase64Url(token);
  } catch {
    throw invalidMapUrl();
  }
}

function isCell(value: string): boolean {
  return /^[0-9a-f]+$/i.test(value);
}

function isToken(value: string): boolean {
  return /^[A-Za-z0-9_-]+$/.test(value);
}

export function invalidMapUrl(): Error {
  return new Error('Map link encoding is invalid');
}
