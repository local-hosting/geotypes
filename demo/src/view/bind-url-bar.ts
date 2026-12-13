import { routeHex, routeHexSvg } from '../../../../waystone/src/core/utils/logistics/route-hex.ts';
import { stumbleMapUrl } from '../sample-url.ts';
import type { TrailmarkBrowserSession, TrailmarkBrowserState, TrailmarkCodec } from '../types/browser-session.ts';
import { ringSegments } from './go-ring.ts';
import { publishMapUrl } from './url-events.ts';

export type UrlBar = {
  remove: () => void;
};

/** Paint the address bar from session state and send intents for DOM events. */
export function bindUrlBar(browser: HTMLElement, session: TrailmarkBrowserSession): UrlBar {
  const form = browser.querySelector('#trailmark-urlbar');
  const input = browser.querySelector('#trailmark-url');
  const favicon = browser.querySelector('#trailmark-favicon');
  const copyButton = browser.querySelector('#trailmark-copy');
  const bytes = browser.querySelector('#trailmark-bytes');
  const stumble = browser.querySelector('#trailmark-stumble');
  const go = browser.querySelector('#trailmark-go');
  const track = go?.querySelector('.go-track');
  const value = go?.querySelector('.go-value');
  if (!(form instanceof HTMLFormElement) || !(input instanceof HTMLInputElement) || !favicon) {
    throw new Error('Trailmark address bar is missing');
  }
  if (!(copyButton instanceof HTMLButtonElement) || !bytes || !(stumble instanceof HTMLButtonElement) || !(go instanceof HTMLButtonElement)) {
    throw new Error('Trailmark address bar is missing');
  }
  if (!(track instanceof SVGGElement) || !(value instanceof SVGGElement)) {
    throw new Error('Trailmark address bar is missing');
  }

  let holding = false;
  let copyTimer = 0;
  let iconKey = '';

  const paint = (): void => {
    const state = session.getState();
    if (input.value !== state.url) input.value = state.url;
    const route = state.route;
    const points = route?.points ?? [];
    const shape = points.map(([lng, lat]) => `${lng},${lat}`).join(';');
    const plate = state.theme === 'dark' ? '#1c1917' : '#ffffff';
    const key = route ? `${route.color}:${shape}:${plate}` : '';
    if (key !== iconKey) {
      iconKey = key;
      favicon.innerHTML = route ? routeHexSvg(routeHex(shape, { color: route.color }), points.length, plate) : '';
    }
    bytes.textContent = `${state.bytes} B`;
    paintCodec(browser, state);
    paintCopy(copyButton, state);
    paintGo(go, track, value, state);
    syncCopyHold();
    publishEffects();
  };

  const syncCopyHold = (): void => {
    const holdingNow = session.getState().copyHold;
    if (holdingNow && !holding) {
      holding = true;
      window.clearTimeout(copyTimer);
      copyTimer = window.setTimeout(() => {
        holding = false;
        session.dispatch({ type: 'url.copy.release' });
      }, 2000);
      return;
    }
    if (!holdingNow) holding = false;
  };

  const publishEffects = (): void => {
    for (const effect of session.takeEffects()) publishMapUrl(effect.name, effect.url, form);
  };

  const unsubscribe = session.subscribe(paint);

  input.addEventListener('input', () => {
    session.dispatch({ type: 'url.input', url: input.value });
  });
  input.addEventListener('paste', (event) => {
    const text = event.clipboardData?.getData('text') ?? '';
    if (!text.trim()) return;
    event.preventDefault();
    session.dispatch({ type: 'url.paste', url: text });
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    session.dispatch({ type: 'url.submit' });
  });
  stumble.addEventListener('click', () => {
    session.dispatch({ type: 'url.replace', url: stumbleMapUrl() });
  });
  copyButton.addEventListener('click', () => {
    void navigator.clipboard?.writeText(input.value);
    session.dispatch({ type: 'url.copy' });
  });
  browser.querySelector('.codec')?.addEventListener('click', (event) => {
    const button = event.target;
    if (!(button instanceof HTMLButtonElement)) return;
    const kind = button.dataset.codec;
    if (!isCodec(kind)) return;
    session.dispatch({ type: 'codec.choose', codec: kind });
  });

  paint();

  return {
    remove() {
      unsubscribe();
      window.clearTimeout(copyTimer);
    },
  };
}

function isCodec(kind: string | undefined): kind is TrailmarkCodec {
  return kind === 'snapshot' || kind === 'packed' || kind === 'binary';
}

function paintCodec(browser: HTMLElement, state: TrailmarkBrowserState): void {
  for (const button of browser.querySelectorAll('.codec button')) {
    if (!(button instanceof HTMLButtonElement)) continue;
    const kind = button.dataset.codec;
    if (!isCodec(kind)) continue;
    const next = state.codec?.[kind];
    button.disabled = !next;
    button.textContent = codecButtonLabel(kind, state);
    button.title = kind === 'binary' ? 'Packed payload bytes for LoRa' : '';
    button.setAttribute('aria-pressed', String(state.codec?.active === kind));
  }
}

function codecButtonLabel(kind: TrailmarkCodec, state: TrailmarkBrowserState): string {
  if (kind === 'snapshot') return state.codec?.snapshotLabel ?? 'Snapshot';
  if (kind === 'packed') return state.codec?.packedLabel ?? 'Packed';
  return state.codec?.binaryLabel ?? 'Binary';
}

function paintCopy(button: HTMLButtonElement, state: TrailmarkBrowserState): void {
  button.classList.toggle('is-copied', state.copied);
  button.title = state.copied ? 'Copied' : 'Copy';
  button.setAttribute('aria-label', state.copied ? 'Map URL copied' : 'Copy map URL');
}

function paintGo(
  go: HTMLButtonElement,
  track: SVGGElement,
  value: SVGGElement,
  state: TrailmarkBrowserState,
): void {
  const playing = state.playback.progress != null;
  go.classList.toggle('is-playing', playing);
  go.setAttribute('aria-label', playing ? 'Playing' : 'Go');
  if (!playing) {
    syncPaths(track, []);
    syncPaths(value, []);
    return;
  }
  const segments = ringSegments(state.playback.parts, state.playback.progress ?? 0);
  syncPaths(track, segments.map((segment) => segment.track));
  syncPaths(value, segments.map((segment) => segment.value).filter((draw) => draw.length > 0));
}

function syncPaths(group: SVGGElement, draws: string[]): void {
  while (group.childElementCount > draws.length) group.lastElementChild?.remove();
  for (let index = 0; index < draws.length; index += 1) {
    let path = group.children[index];
    if (!(path instanceof SVGPathElement)) {
      path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      group.append(path);
    }
    if (path.getAttribute('d') !== draws[index]) path.setAttribute('d', draws[index] ?? '');
  }
}
