import { routeHex, routeHexSvg } from '../../waystone/src/core/utils/logistics/route-hex.ts';
import { isMapReplayUrl } from '../../waystone/src/core/utils/replay/index.ts';
import { mapCodecChoice, mapIconSeed, type MapCodec } from './codec-url.ts';
import { ringSegments } from './go-ring.ts';
import { mapPlaybackEvent, mapUrlEvents, publishMapUrl, type MapPlaybackDetail } from './url-events.ts';

export type UrlBar = {
  setUrl: (url: string) => void;
};

export function bindUrlBar(browser: HTMLElement): UrlBar {
  const form = browser.querySelector('#trailmark-urlbar');
  const input = browser.querySelector('#trailmark-url');
  const favicon = browser.querySelector('#trailmark-favicon');
  const copyButton = browser.querySelector('#trailmark-copy');
  const bytes = browser.querySelector('#trailmark-bytes');
  const go = browser.querySelector('#trailmark-go');
  const track = go?.querySelector('.go-track');
  const value = go?.querySelector('.go-value');
  if (!(form instanceof HTMLFormElement) || !(input instanceof HTMLInputElement) || !favicon) {
    throw new Error('Trailmark address bar is missing');
  }
  if (!(copyButton instanceof HTMLButtonElement) || !bytes || !(go instanceof HTMLButtonElement)) {
    throw new Error('Trailmark address bar is missing');
  }
  if (!(track instanceof SVGGElement) || !(value instanceof SVGGElement)) {
    throw new Error('Trailmark address bar is missing');
  }

  let shown = '';
  let copiedText = '';
  let copiedHold = false;
  let copiedTimer = 0;

  browser.addEventListener(mapPlaybackEvent, (event) => {
    const detail = (event as CustomEvent<MapPlaybackDetail>).detail;
    const playing = detail.progress != null;
    go.classList.toggle('is-playing', playing);
    go.setAttribute('aria-label', playing ? 'Playing' : 'Go');
    if (detail.progress == null) {
      syncPaths(track, []);
      syncPaths(value, []);
      return;
    }
    const segments = ringSegments(detail.parts, detail.progress);
    syncPaths(track, segments.map((segment) => segment.track));
    syncPaths(value, segments.map((segment) => segment.value).filter((draw) => draw.length > 0));
  });

  const paint = () => {
    const url = input.value.trim();
    favicon.innerHTML = url ? routeHexSvg(routeHex(mapIconSeed(url))) : '';
    bytes.textContent = `${new TextEncoder().encode(input.value).length} B`;
    paintCodec(form, url);
    const copied = copiedHold || (copiedText.length > 0 && input.value === copiedText);
    copyButton.classList.toggle('is-copied', copied);
    copyButton.title = copied ? 'Copied' : 'Copy';
    copyButton.setAttribute('aria-label', copied ? 'Map URL copied' : 'Copy map URL');
    publishMapUrl(mapUrlEvents.input, url, form);
    if (!isMapReplayUrl(url) || url === shown) return;
    shown = url;
    publishMapUrl(mapUrlEvents.change, url, form);
  };

  const show = (url: string) => {
    input.value = url;
    shown = '';
    paint();
  };

  form.querySelector('.codec')?.addEventListener('click', (event) => {
    const button = event.target;
    if (!(button instanceof HTMLButtonElement)) return;
    const kind = button.dataset.codec;
    if (kind !== 'snapshot' && kind !== 'packed') return;
    const choice = mapCodecChoice(input.value);
    const next = choice?.[kind];
    if (!next || next === input.value.trim()) return;
    input.value = next;
    shown = next;
    paint();
  });

  input.addEventListener('input', paint);
  input.addEventListener('paste', (event) => {
    const text = event.clipboardData?.getData('text') ?? '';
    if (!text.trim()) return;
    event.preventDefault();
    const url = text.trim();
    show(url);
    publishMapUrl(mapUrlEvents.paste, url, form);
    if (!isMapReplayUrl(url)) publishMapUrl(mapUrlEvents.submit, url, form);
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const url = input.value.trim();
    publishMapUrl(mapUrlEvents.submit, url, form);
    if (isMapReplayUrl(url)) shown = url;
  });
  copyButton.addEventListener('click', () => {
    const url = input.value;
    void navigator.clipboard?.writeText(url);
    copiedText = url;
    copiedHold = true;
    window.clearTimeout(copiedTimer);
    copiedTimer = window.setTimeout(() => {
      copiedHold = false;
      paint();
    }, 2000);
    paint();
    publishMapUrl(mapUrlEvents.copy, url.trim(), form);
  });

  return {
    setUrl(url: string) {
      show(url);
    },
  };
}

const codecLabel: Record<MapCodec, string> = {
  snapshot: 'Snapshot',
  packed: 'Packed',
};

function paintCodec(form: HTMLElement, url: string): void {
  const choice = mapCodecChoice(url);
  for (const button of form.querySelectorAll('.codec button')) {
    if (!(button instanceof HTMLButtonElement)) continue;
    const kind = button.dataset.codec;
    if (kind !== 'snapshot' && kind !== 'packed') continue;
    const next = choice?.[kind];
    button.disabled = !next;
    button.textContent = next ? `${codecLabel[kind]} ${next.length}` : codecLabel[kind];
    button.setAttribute('aria-pressed', String(choice?.active === kind));
  }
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
