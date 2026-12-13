/**
 * Frame model behind `wsr1`–`wsr4` links: camera recordings, decoded into trails.
 * Internal to the legacy decoder; new links carry waypoints (`./trail.ts`).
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
