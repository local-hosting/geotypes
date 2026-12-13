/**
 * A trail is an ordered list of waypoints that a `map://` link carries.
 * Any marker, place, camera stop, or GeoJSON geometry can become a waypoint.
 */

export const TRAIL_VERSION = 1;

/** `[lng, lat]` in degrees. */
export type LngLat = [number, number];

export type TrailEase = 'smooth' | 'linear' | 'in' | 'out';

/** How a player should frame this waypoint. Players derive anything left out. */
export type WaypointView = {
  zoom?: number;
  pitch?: number;
  bearing?: number;
};

export type Waypoint = {
  position: LngLat;
  /** Milliseconds from the start of the trail. */
  at?: number;
  /** Geotype slug from `@local-hosting/trailmark/places`. */
  geotype?: string;
  label?: string;
  view?: WaypointView;
  /** JSON-safe extras carried as-is. */
  props?: Record<string, unknown>;
};

export type Trail = {
  version: typeof TRAIL_VERSION;
  id: string;
  waypoints: Waypoint[];
  ease?: TrailEase;
  theme?: string;
};

export type TrailOptions = {
  id?: string;
  ease?: TrailEase;
  theme?: string;
  /** Spacing for waypoints that arrive without `at`. */
  stepMs?: number;
};

/** Marker-like object: `{ lng, lat }`, `{ lon, lat }`, or `{ longitude, latitude }`. */
export type PointLike =
  | { lng: number; lat: number }
  | { lon: number; lat: number }
  | { longitude: number; latitude: number };

/** Camera-like object; its pose becomes the waypoint view. */
export type CameraLike = { center: LngLat; zoom?: number; pitch?: number; bearing?: number };

export type GeoJsonGeometry =
  | { type: 'Point'; coordinates: number[] }
  | { type: 'MultiPoint' | 'LineString'; coordinates: number[][] };

export type GeoJsonFeature = {
  type: 'Feature';
  geometry: GeoJsonGeometry | null;
  properties?: Record<string, unknown> | null;
};

export type GeoJsonFeatureCollection = { type: 'FeatureCollection'; features: GeoJsonFeature[] };

export type WaypointSource =
  | Waypoint
  | LngLat
  | PointLike
  | CameraLike
  | { coordinates: LngLat }
  | GeoJsonGeometry
  | GeoJsonFeature
  | GeoJsonFeatureCollection;

export type MapUrlEncoding = {
  code: string;
  scope: string | null;
  /** Country-code label when the host is a region domain such as `ny.us`. */
  country: string | null;
  region: string | null;
};

export type MapRegion = {
  /** Country-code label, the same two letters as a domain such as `us` or `ca`. */
  country: string;
  code: string;
};
