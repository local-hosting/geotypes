export { compactH3CellId, expandH3CellId, outerScopeCell, regionForWaypoints } from './trail/host.js';
export { decodeTrail, encodeTrail, trailFromBytes, trailToBytes, trailToUrl } from './trail/link.js';
export { createTrail, readTrail, toWaypoints } from './trail/sources.js';
export { encodingFromMapUrl, isMapUrl } from './trail/url.js';
export {
  TRAIL_VERSION,
  type CameraLike,
  type GeoJsonFeature,
  type GeoJsonFeatureCollection,
  type GeoJsonGeometry,
  type LngLat,
  type MapRegion,
  type MapUrlEncoding,
  type PointLike,
  type Trail,
  type TrailEase,
  type TrailOptions,
  type Waypoint,
  type WaypointSource,
  type WaypointView,
} from './types/trail.js';
