/**
 * Framework-neutral trailmark browser session.
 * Vanilla DOM, React, and Vue all subscribe to this state and dispatch intents.
 */

export type TrailmarkCodec = 'snapshot' | 'packed';

export type TrailmarkCodecChoice = {
  active: TrailmarkCodec | null;
  snapshot: string;
  packed: string;
};

export type TrailmarkCameraStop = {
  lng: number;
  lat: number;
  zoom: number;
  theme?: string;
};

export type TrailmarkPadField = 'theme' | 'scope' | 'stops' | 'stop' | 'lat' | 'lng' | 'zoom';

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
};

export type TrailmarkRoute = {
  points: [number, number][];
  color: string;
};

export type TrailmarkCodecState = TrailmarkCodecChoice & {
  snapshotLabel: string;
  packedLabel: string;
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
  camera: (TrailmarkCameraStop & { generation: number }) | null;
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
  | { type: 'pad.edit'; field: TrailmarkPadField; value: string };

export type TrailmarkBrowserListener = (state: TrailmarkBrowserState) => void;

export type TrailmarkBrowserSession = {
  getState: () => TrailmarkBrowserState;
  subscribe: (listener: TrailmarkBrowserListener) => () => void;
  dispatch: (intent: TrailmarkBrowserIntent) => void;
  /** URL effects from the latest dispatch. A view publishes these once. */
  takeEffects: () => TrailmarkUrlEffect[];
  remove: () => void;
};
