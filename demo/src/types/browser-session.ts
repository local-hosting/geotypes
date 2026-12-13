/**
 * Framework-neutral trailmark browser session.
 * Vanilla DOM, React, and Vue all subscribe to this state and dispatch intents.
 */

export type TrailmarkCodec = 'snapshot' | 'packed' | 'binary';

export type TrailmarkCodecChoice = {
  active: TrailmarkCodec | null;
  snapshot: string;
  packed: string;
  /** Hex of the packed token: codec id plus payload, the LoRa frame body. */
  binary: string;
};

export type TrailmarkCameraStop = {
  lng: number;
  lat: number;
  zoom: number;
  theme?: string;
};

/** A notes edit eases. One stop cuts. Several stops stay framed together. */
export type TrailmarkCameraMotion = 'jump' | 'fly' | 'fit';

export type TrailmarkPadField = 'theme' | 'scope' | 'stops' | 'stop' | 'h3' | 'zoom';

export type TrailmarkPadLine = {
  name: TrailmarkPadField;
  value: string;
  choices: string[];
};

export type TrailmarkPadState = {
  /** Empty when the lines describe an open map. */
  problem: string;
  lines: TrailmarkPadLine[];
};

export type TrailmarkMapPort = {
  isReplayUrl(url: string): boolean;
  codec(url: string): TrailmarkCodecChoice | null;
  iconSeed(url: string): string;
  color(seed: string): string;
  /** Throws when the URL is a map link that cannot be decoded. */
  frames(url: string): TrailmarkCameraStop[];
  scope(url: string): string;
  /** Center of a scope cell, or null when the text is not a cell. */
  cellCenter(cell: string): { lat: number; lng: number } | null;
  /** Compact H3 cell for a camera center at this zoom. */
  cellAt(lat: number, lng: number, zoom: number): string;
  /** The same map with every frame in this theme, or null when the link cannot be rewritten. */
  themedUrl(url: string, theme: string): string | null;
  /**
   * The same map at this camera.
   * `stop` is the frame whose center moves; null keeps every center and sets zoom.
   */
  cameraUrl(
    url: string,
    camera: { lat: number; lng: number; zoom: number },
    stop: number | null,
  ): string | null;
};

export type TrailmarkRoute = {
  points: [number, number][];
  color: string;
  /** 0–1 along the line. The vehicle and the trail behind it follow this. */
  progress: number;
};

export type TrailmarkCodecState = TrailmarkCodecChoice & {
  snapshotLabel: string;
  packedLabel: string;
  binaryLabel: string;
};

export type TrailmarkPlaybackState = {
  /** Changes each time a track starts, so a view can restart its clock. */
  run: number;
  running: boolean;
  progress: number | null;
  parts: number;
  index: number;
  stepMs: number;
};

export type TrailmarkBrowserState = {
  url: string;
  bytes: number;
  iconSeed: string;
  codec: TrailmarkCodecState | null;
  copied: boolean;
  copyHold: boolean;
  status: string;
  route: TrailmarkRoute | null;
  theme: string;
  camera: (TrailmarkCameraStop & { generation: number; motion: TrailmarkCameraMotion }) | null;
  pad: TrailmarkPadState;
  playback: TrailmarkPlaybackState;
};

export type TrailmarkUrlEventName =
  | 'trailmark:url:input'
  | 'trailmark:url:change'
  | 'trailmark:url:submit'
  | 'trailmark:url:copy'
  | 'trailmark:url:paste';

export type TrailmarkUrlEffect = {
  name: TrailmarkUrlEventName;
  url: string;
};

export type TrailmarkBrowserIntent =
  | { type: 'url.input'; url: string }
  | { type: 'url.replace'; url: string }
  | { type: 'url.paste'; url: string }
  | { type: 'url.submit' }
  | { type: 'url.copy' }
  | { type: 'url.copy.release' }
  | { type: 'codec.choose'; codec: TrailmarkCodec }
  | { type: 'playback.step' }
  | { type: 'playback.clock'; now: number }
  | { type: 'pad.edit'; field: TrailmarkPadField; value: string }
  /** The map framed a route. Notes follow that camera; the view does not move again. */
  | { type: 'camera.frame'; lat: number; lng: number; zoom: number };

export type TrailmarkBrowserListener = (state: TrailmarkBrowserState) => void;

export type TrailmarkBrowserSession = {
  getState: () => TrailmarkBrowserState;
  subscribe: (listener: TrailmarkBrowserListener) => () => void;
  dispatch: (intent: TrailmarkBrowserIntent) => void;
  /** URL effects from the latest dispatch. A view publishes these once. */
  takeEffects: () => TrailmarkUrlEffect[];
  remove: () => void;
};
