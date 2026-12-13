/**
 * Events for typing a map URL into the address bar.
 * Every name starts with `trailmark:url`.
 */

export const mapUrlEvents = {
  namespace: 'trailmark:url',
  input: 'trailmark:url:input',
  change: 'trailmark:url:change',
  submit: 'trailmark:url:submit',
  copy: 'trailmark:url:copy',
  paste: 'trailmark:url:paste',
} as const;

type MapUrlEventKey = Exclude<keyof typeof mapUrlEvents, 'namespace'>;

export type MapUrlEventName = typeof mapUrlEvents[MapUrlEventKey];

export type MapUrlDetail = {
  url: string;
};

export const mapPlaybackEvent = 'trailmark:playback';

export type MapPlaybackDetail = {
  progress: number | null;
  /** Routes between consecutive points. One arc each while playback is running. */
  parts: number;
  /** Stop the camera is on, starting at 0. */
  index: number;
};

export function publishPlayback(
  progress: number | null,
  target: EventTarget,
  parts = 0,
  index = 0,
): void {
  target.dispatchEvent(new CustomEvent<MapPlaybackDetail>(mapPlaybackEvent, {
    bubbles: true,
    detail: { progress, parts: progress == null ? 0 : parts, index },
  }));
}

export function publishMapUrl(name: MapUrlEventName, url: string, target: EventTarget): void {
  target.dispatchEvent(new CustomEvent<MapUrlDetail>(name, {
    bubbles: true,
    detail: { url },
  }));
}
