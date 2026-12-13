/**
 * `wsr1`–`wsr4` camera recordings: frozen formats that older `map://` links still use.
 * They decode into trails; new links are written as `wsr5` trails.
 */

import type { MapReplayFrame, MapReplayTrack } from '../../types/legacy-replay.js';
import {
  MAP_REPLAY_ENCODING_PREFIX,
  MAP_REPLAY_PACKED_PREFIX,
  MAP_REPLAY_PATH_PREFIX,
  MAP_REPLAY_TRACK_VERSION,
} from '../../types/legacy-replay.js';
import { TRAIL_VERSION, type Trail, type Waypoint } from '../../types/trail.js';
import { decodeBase64Url, encodeBase64Url } from '../bytes.js';
import { decodeReplayTrackBytes, encodeReplayTrackBytes } from './binary.js';
import { decodeMapReplayPath } from './h3-path.js';
import { decodeMapReplayPacked } from './packed.js';

const MAP_REPLAY_JSON_ENCODING_PREFIX = 'wsr1.';

/** One waypoint per frame: the camera center, its pose as the view, and any selection as props. */
export function trailFromFrames(track: MapReplayTrack): Trail {
  const theme = track.frames[0]?.theme;
  return {
    version: TRAIL_VERSION,
    id: track.mapId,
    waypoints: track.frames.map(waypointFromFrame),
    ...(track.ease ? { ease: track.ease } : {}),
    ...(theme ? { theme } : {}),
  };
}

function waypointFromFrame(frame: MapReplayFrame): Waypoint {
  const { center, zoom, pitch, bearing } = frame.camera;
  return {
    position: [center[0], center[1]],
    at: frame.at,
    view: { zoom, pitch, bearing },
    ...(frame.selection ? { props: { selection: structuredClone(frame.selection) } } : {}),
  };
}

export function readMapReplayTrack(value: unknown): MapReplayTrack {
  if (!isRecord(value)) throw new Error('Replay track must be an object');
  if (value.version !== MAP_REPLAY_TRACK_VERSION) {
    throw new Error('Unsupported replay track version');
  }
  if (typeof value.mapId !== 'string') throw new Error('Replay track mapId must be a string');
  if (!Array.isArray(value.frames)) throw new Error('Replay track frames must be an array');

  const frames = value.frames.map((frame) => readMapReplayFrame(frame));
  for (let index = 1; index < frames.length; index += 1) {
    if (frames[index].at < frames[index - 1].at) {
      throw new Error('Replay frames must be in time order');
    }
  }
  return { version: MAP_REPLAY_TRACK_VERSION, mapId: value.mapId, frames };
}

export function parseMapReplayTrack(text: string): MapReplayTrack {
  return readMapReplayTrack(JSON.parse(text));
}

export function serializeMapReplayTrack(track: MapReplayTrack): string {
  return JSON.stringify(track);
}

export function encodeMapReplayTrack(track: MapReplayTrack): string {
  return MAP_REPLAY_ENCODING_PREFIX + encodeBase64Url(encodeReplayTrackBytes(readMapReplayTrack(track)));
}

/** Frames from a bare `wsr1`–`wsr4` code (or the bare JSON and base64 forms before prefixes). */
export function decodeLegacyCode(text: string): MapReplayTrack {
  if (text.startsWith('{')) return parseMapReplayTrack(text);
  if (text.startsWith(MAP_REPLAY_JSON_ENCODING_PREFIX)) {
    return decodeJsonPayload(text.slice(MAP_REPLAY_JSON_ENCODING_PREFIX.length));
  }
  if (text.startsWith(MAP_REPLAY_PATH_PREFIX)) {
    try {
      return decodeMapReplayPath(text);
    } catch (error) {
      throw invalidEncoding(error);
    }
  }
  if (text.startsWith(MAP_REPLAY_PACKED_PREFIX)) {
    try {
      return readMapReplayTrack(decodeMapReplayPacked(text));
    } catch (error) {
      throw invalidEncoding(error);
    }
  }
  const payload = text.startsWith(MAP_REPLAY_ENCODING_PREFIX)
    ? text.slice(MAP_REPLAY_ENCODING_PREFIX.length)
    : text;
  try {
    return readMapReplayTrack(decodeReplayTrackBytes(decodeBase64Url(payload)));
  } catch (error) {
    if (text.startsWith(MAP_REPLAY_ENCODING_PREFIX)) throw invalidEncoding(error);
    try {
      return decodeJsonPayload(payload);
    } catch (jsonError) {
      throw invalidEncoding(jsonError);
    }
  }
}

function readMapReplayFrame(value: unknown): MapReplayFrame {
  if (!isRecord(value)) throw new Error('Replay frame must be an object');
  if (typeof value.at !== 'number' || !Number.isFinite(value.at)) {
    throw new Error('Replay frame time must be a finite number');
  }
  if (typeof value.theme !== 'string') throw new Error('Replay frame theme must be a string');
  return cloneMapReplayFrame({
    at: value.at,
    camera: readCamera(value.camera),
    viewport: readViewport(value.viewport),
    selection: readSelection(value.selection),
    layers: readLayers(value.layers),
    theme: value.theme,
  });
}

function readCamera(value: unknown): MapReplayFrame['camera'] {
  if (!isRecord(value) || !Array.isArray(value.center) || value.center.length < 2) {
    throw new Error('Replay frame camera is invalid');
  }
  const invalid = 'Replay frame camera is invalid';
  return {
    center: [readFinite(value.center[0], invalid), readFinite(value.center[1], invalid)],
    zoom: readFinite(value.zoom, invalid),
    pitch: readFinite(value.pitch, invalid),
    bearing: readFinite(value.bearing, invalid),
    at: isFiniteNumber(value.at) ? value.at : undefined,
  };
}

function readViewport(value: unknown): MapReplayFrame['viewport'] {
  if (value == null) return null;
  if (!isRecord(value)) throw new Error('Replay frame viewport is invalid');
  return {
    west: readFinite(value.west, 'Replay frame viewport is invalid'),
    south: readFinite(value.south, 'Replay frame viewport is invalid'),
    east: readFinite(value.east, 'Replay frame viewport is invalid'),
    north: readFinite(value.north, 'Replay frame viewport is invalid'),
  };
}

function readSelection(value: unknown): MapReplayFrame['selection'] {
  if (value == null) return null;
  if (!isRecord(value) || typeof value.id !== 'string') {
    throw new Error('Replay frame selection is invalid');
  }
  return {
    id: value.id,
    kind: typeof value.kind === 'string' ? value.kind : undefined,
    coordinates: readCoordinate(value.coordinates),
    properties: isRecord(value.properties) ? { ...value.properties } : undefined,
  };
}

function readLayers(value: unknown): MapReplayFrame['layers'] {
  if (!isRecord(value)) throw new Error('Replay frame layers must be an object');
  const layers: MapReplayFrame['layers'] = {};
  for (const [id, layer] of Object.entries(value)) {
    if (!isRecord(layer) || (layer.visible !== true && layer.visible !== false)) {
      throw new Error(`Replay frame layer "${id}" is invalid`);
    }
    const layerId = typeof layer.id === 'string' ? layer.id : id;
    layers[id] = { ...layer, id: layerId, visible: layer.visible };
  }
  return layers;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readFinite(value: unknown, message: string): number {
  if (!isFiniteNumber(value)) throw new Error(message);
  return value;
}

function readCoordinate(value: unknown): [number, number] | undefined {
  if (!Array.isArray(value) || value.length < 2) return undefined;
  if (!isFiniteNumber(value[0]) || !isFiniteNumber(value[1])) return undefined;
  return [value[0], value[1]];
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function decodeJsonPayload(payload: string): MapReplayTrack {
  try {
    return parseMapReplayTrack(new TextDecoder().decode(decodeBase64Url(payload)));
  } catch (error) {
    throw invalidEncoding(error);
  }
}

function invalidEncoding(error: unknown): Error {
  if (error instanceof Error && /^(Replay|Unsupported)/.test(error.message)) return error;
  return new Error('Replay playback encoding is invalid');
}

function cloneMapReplayFrame(frame: MapReplayFrame): MapReplayFrame {
  return structuredClone(frame);
}
