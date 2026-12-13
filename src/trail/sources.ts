/** Turn markers, coordinates, cameras, and GeoJSON into waypoints, and check a trail's shape. */

import {
  TRAIL_VERSION,
  type GeoJsonFeature,
  type LngLat,
  type Trail,
  type TrailEase,
  type TrailOptions,
  type Waypoint,
  type WaypointSource,
  type WaypointView,
} from '../types/trail.js';

const EASES = new Set<TrailEase>(['smooth', 'linear', 'in', 'out']);
const RESERVED_PROPS = new Set(['geotype', 'label', 'name', 'at', 'zoom', 'pitch', 'bearing']);

/** Every waypoint a source describes. Lines and collections give one waypoint per vertex or feature. */
export function toWaypoints(source: WaypointSource | readonly WaypointSource[]): Waypoint[] {
  if (isLngLat(source)) return [{ position: [source[0], source[1]] }];
  if (Array.isArray(source)) return source.flatMap((item) => toWaypoints(item));
  return fromObject(source as Record<string, unknown>);
}

export function createTrail(source: WaypointSource | readonly WaypointSource[], options: TrailOptions = {}): Trail {
  const waypoints = toWaypoints(source);
  if (options.stepMs !== undefined) {
    const step = options.stepMs;
    waypoints.forEach((point, index) => {
      point.at ??= index * step;
    });
  }
  return readTrail({
    version: TRAIL_VERSION,
    id: options.id ?? '',
    waypoints,
    ...(options.ease ? { ease: options.ease } : {}),
    ...(options.theme ? { theme: options.theme } : {}),
  });
}

/** A validated copy of an unknown value, or a descriptive error. */
export function readTrail(value: unknown): Trail {
  if (!isRecord(value)) throw new Error('Trail must be an object');
  if (value.version !== TRAIL_VERSION) throw new Error('Unsupported trail version');
  if (typeof value.id !== 'string') throw new Error('Trail id must be a string');
  if (!Array.isArray(value.waypoints)) throw new Error('Trail waypoints must be an array');
  if (value.ease !== undefined && !EASES.has(value.ease as TrailEase)) throw new Error('Trail ease is unknown');
  if (value.theme !== undefined && typeof value.theme !== 'string') throw new Error('Trail theme must be a string');
  const waypoints = value.waypoints.map((point, index) => readWaypoint(point, index));
  let lastAt = 0;
  for (const point of waypoints) {
    if (point.at === undefined) continue;
    if (point.at < lastAt) throw new Error('Trail waypoints must be in time order');
    lastAt = point.at;
  }
  return {
    version: TRAIL_VERSION,
    id: value.id,
    waypoints,
    ...(value.ease ? { ease: value.ease as TrailEase } : {}),
    ...(value.theme ? { theme: value.theme as string } : {}),
  };
}

function fromObject(source: Record<string, unknown>): Waypoint[] {
  switch (source.type) {
    case 'FeatureCollection':
      return (source.features as GeoJsonFeature[]).flatMap((feature) => fromObject(feature));
    case 'Feature':
      return fromFeature(source as GeoJsonFeature);
    case 'Point':
      return [{ position: lngLat(source.coordinates) }];
    case 'MultiPoint':
    case 'LineString':
      return (source.coordinates as unknown[]).map((coordinates) => ({ position: lngLat(coordinates) }));
    default:
      return [fromPointLike(source)];
  }
}

function fromFeature(feature: GeoJsonFeature): Waypoint[] {
  if (!feature.geometry) return [];
  const properties = feature.properties ?? {};
  const details = featureDetails(properties);
  return fromObject(feature.geometry).map((point) => ({ ...point, ...details }));
}

function featureDetails(properties: Record<string, unknown>): Omit<Waypoint, 'position'> {
  const label = properties.label ?? properties.name;
  const view = readView(properties);
  const props = Object.fromEntries(Object.entries(properties).filter(([key]) => !RESERVED_PROPS.has(key)));
  return {
    ...(typeof properties.at === 'number' ? { at: properties.at } : {}),
    ...(typeof properties.geotype === 'string' ? { geotype: properties.geotype } : {}),
    ...(typeof label === 'string' ? { label } : {}),
    ...(view ? { view } : {}),
    ...(Object.keys(props).length > 0 ? { props } : {}),
  };
}

function fromPointLike(source: Record<string, unknown>): Waypoint {
  if ('position' in source) return source as Waypoint;
  if ('center' in source) {
    const view = readView(source);
    return { position: lngLat(source.center), ...(view ? { view } : {}) };
  }
  if ('coordinates' in source) return { position: lngLat(source.coordinates) };
  const lng = source.lng ?? source.lon ?? source.longitude;
  const lat = source.lat ?? source.latitude;
  return { position: lngLat([lng, lat]) };
}

function readWaypoint(value: unknown, index: number): Waypoint {
  const where = `Trail waypoint ${index}`;
  if (!isRecord(value)) throw new Error(`${where} must be an object`);
  const position = lngLat(value.position, where);
  if (value.at !== undefined && !(isFiniteNumber(value.at) && value.at >= 0)) throw new Error(`${where} time is invalid`);
  for (const key of ['geotype', 'label'] as const) {
    if (value[key] !== undefined && typeof value[key] !== 'string') throw new Error(`${where} ${key} must be a string`);
  }
  if (value.props !== undefined && !isRecord(value.props)) throw new Error(`${where} props must be an object`);
  const view = value.view === undefined ? null : readView(value.view, where);
  return {
    position,
    ...(value.at !== undefined ? { at: value.at as number } : {}),
    ...(value.geotype ? { geotype: value.geotype as string } : {}),
    ...(value.label ? { label: value.label as string } : {}),
    ...(view ? { view } : {}),
    ...(value.props ? { props: structuredClone(value.props) } : {}),
  };
}

function readView(value: unknown, where = 'Waypoint'): WaypointView | null {
  if (!isRecord(value)) throw new Error(`${where} view must be an object`);
  const view: WaypointView = {};
  if (value.zoom !== undefined) view.zoom = readRange(value.zoom, 0, 24, `${where} zoom`);
  if (value.pitch !== undefined) view.pitch = readRange(value.pitch, 0, 90, `${where} pitch`);
  if (value.bearing !== undefined) view.bearing = readRange(value.bearing, -360, 360, `${where} bearing`);
  return Object.keys(view).length > 0 ? view : null;
}

function lngLat(value: unknown, where = 'Waypoint'): LngLat {
  if (!Array.isArray(value) || value.length < 2) throw new Error(`${where} position must be [lng, lat]`);
  return [readRange(value[0], -180, 180, `${where} longitude`), readRange(value[1], -90, 90, `${where} latitude`)];
}

function readRange(value: unknown, min: number, max: number, label: string): number {
  if (!isFiniteNumber(value) || value < min || value > max) throw new Error(`${label} is out of range`);
  return value;
}

function isLngLat(value: unknown): value is LngLat {
  return Array.isArray(value) && value.length >= 2 && typeof value[0] === 'number' && typeof value[1] === 'number';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}
