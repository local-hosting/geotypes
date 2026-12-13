/**
 * `map://` replay wire model: a time-ordered series of view frames.
 * Shapes stay structural so map runtimes can pass their own camera and layer documents.
 */

export const MAP_REPLAY_TRACK_VERSION = 1;

export const MAP_REPLAY_ENCODING_PREFIX = 'wsr2.';

/** Discrete H3 cell walk. Smaller than `wsr2` when only the camera path changes. */
export const MAP_REPLAY_PATH_PREFIX = 'wsr3.';

/** Packed camera deltas. Smaller than `wsr2` on a long cruise with a steady pose. */
export const MAP_REPLAY_PACKED_PREFIX = 'wsr4.';

export type MapReplayCamera = {
  /** `[lng, lat]` */
  center: [number, number];
  zoom: number;
  pitch: number;
  bearing: number;
  at?: number;
};

export type MapReplayBounds = {
  west: number;
  south: number;
  east: number;
  north: number;
};

export type MapReplaySelection = {
  id: string;
  kind?: string;
  coordinates?: [number, number];
  properties?: Record<string, unknown>;
};

export type MapReplayLayer = {
  id: string;
  visible: boolean;
  type?: string;
  sourceId?: string;
  paint?: Record<string, unknown>;
  layout?: Record<string, unknown>;
  beforeId?: string;
  [key: string]: unknown;
};

export type MapReplayFrame = {
  at: number;
  camera: MapReplayCamera;
  viewport: MapReplayBounds | null;
  selection: MapReplaySelection | null;
  layers: Record<string, MapReplayLayer>;
  theme: string;
};

export type MapReplayEase = 'smooth' | 'linear' | 'in' | 'out';

export type MapReplayTrack = {
  version: typeof MAP_REPLAY_TRACK_VERSION;
  mapId: string;
  frames: MapReplayFrame[];
  ease?: MapReplayEase;
};

export type MapReplayInput = MapReplayTrack | string;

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
