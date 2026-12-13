import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { brightenHex } from '../../../../waystone/src/core/utils/color/index.ts';
import type { TrailmarkCameraStop, TrailmarkMapPort } from '../types/browser-session.ts';
import { createBrowserSession } from './create-browser-session.ts';

const stops: TrailmarkCameraStop[] = [
  { lng: 1, lat: 2, zoom: 3 },
  { lng: 4, lat: 5, zoom: 6 },
];

function mapPort(): TrailmarkMapPort {
  return {
    isReplayUrl: (url) => url.startsWith('map://'),
    codec: (url) => {
      if (!url.startsWith('map://')) return null;
      return { active: 'snapshot', snapshot: url, packed: `${url}.packed`, binary: '01020304' };
    },
    iconSeed: (url) => `seed:${url}`,
    color: () => '#336699',
    frames: (url) => {
      if (url.includes('bad')) throw new Error('bad map');
      if (url.includes('empty')) return [];
      const theme = url.includes('theme=dark') ? 'dark' : 'light';
      const source = url.includes('one') ? stops.slice(0, 1) : stops;
      return source.map((stop) => ({ ...stop, theme }));
    },
    scope: () => 'cell',
    cellCenter: (cell) => (cell === 'cell' ? { lat: 9, lng: 8 } : null),
    cellAt: (lat, lng, zoom) => `${lat},${lng},${zoom}`,
    themedUrl: (url, theme) => {
      if (theme !== 'light' && theme !== 'dark') return null;
      const base = url.split('?')[0]?.split('#')[0] ?? url;
      return theme === 'light' ? base : `${base}?theme=dark`;
    },
    cameraUrl: (url, camera, stop) => {
      if (!Number.isFinite(camera.zoom)) return null;
      const base = url.split('#')[0]?.split('?')[0] ?? url;
      const place = stop == null ? '' : `/${stop}/${camera.lng},${camera.lat}`;
      return `${base}#zoom=${camera.zoom}${place}`;
    },
  };
}

describe('browser session', () => {
  it('opens a map url and tells the view once', () => {
    const session = createBrowserSession(mapPort());
    let paints = 0;
    session.subscribe(() => {
      paints += 1;
    });
    session.dispatch({ type: 'url.replace', url: 'map://trip' });
    const state = session.getState();
    assert.equal(paints, 1);
    assert.equal(state.url, 'map://trip');
    assert.equal(state.iconSeed, 'seed:map://trip');
    assert.equal(state.bytes, 'map://trip'.length);
    assert.equal(state.codec?.snapshotLabel, `Snapshot ${'map://trip'.length}`);
    assert.equal(state.codec?.binaryLabel, 'Binary 4');
    assert.equal(state.status, '');
    assert.deepEqual(state.route?.points, [[1, 2], [4, 5]]);
    assert.equal(state.route?.color, '#336699');
    assert.equal(state.camera?.generation, 1);
    assert.equal(state.camera?.motion, 'fit');
    assert.equal(state.camera?.lng, 1);
    assert.equal(state.route?.progress, 0);
    assert.equal(state.pad.lines.map((line) => line.name).join(), 'theme,scope,stops,stop,h3,zoom');
    assert.equal(state.pad.lines.find((line) => line.name === 'h3')?.value, '2,1,3');
    assert.equal(state.playback.running, true);
    assert.equal(state.playback.progress, null);
    assert.deepEqual(session.takeEffects().map((effect) => effect.name), [
      'trailmark:url:input',
      'trailmark:url:change',
    ]);
    assert.deepEqual(session.takeEffects(), []);
  });

  it('cuts to a map that has one stop', () => {
    const session = createBrowserSession(mapPort());
    session.dispatch({ type: 'url.replace', url: 'map://one' });
    const state = session.getState();
    assert.equal(state.camera?.motion, 'jump');
    assert.deepEqual(state.route?.points, [[1, 2]]);
    assert.equal(state.route?.progress, 0);
  });

  it('keeps a second keystroke of the same url from reopening the map', () => {
    const session = createBrowserSession(mapPort());
    session.dispatch({ type: 'url.replace', url: 'map://trip' });
    session.takeEffects();
    session.dispatch({ type: 'url.input', url: 'map://trip' });
    assert.equal(session.getState().camera?.generation, 1);
    assert.deepEqual(session.takeEffects().map((effect) => effect.name), ['trailmark:url:input']);
  });

  it('restarts playback when the address is submitted again', () => {
    const session = createBrowserSession(mapPort());
    session.dispatch({ type: 'url.replace', url: 'map://trip' });
    session.dispatch({ type: 'url.submit' });
    const state = session.getState();
    assert.equal(state.camera?.generation, 2);
    assert.equal(state.playback.run, 2);
    assert.deepEqual(session.takeEffects().map((effect) => effect.name), ['trailmark:url:submit']);
  });

  it('marks a rejected address only when it is submitted', () => {
    const session = createBrowserSession(mapPort());
    session.dispatch({ type: 'url.input', url: 'nope' });
    assert.equal(session.getState().status, '');
    session.dispatch({ type: 'url.submit' });
    assert.equal(session.getState().status, 'Not a map URL');
    assert.equal(session.getState().playback.running, false);
  });

  it('publishes paste, then submit, for a value that is not a map url', () => {
    const session = createBrowserSession(mapPort());
    session.dispatch({ type: 'url.paste', url: '  nope  ' });
    const state = session.getState();
    assert.equal(state.url, 'nope');
    assert.equal(state.status, 'Not a map URL');
    assert.deepEqual(session.takeEffects().map((effect) => effect.name), [
      'trailmark:url:input',
      'trailmark:url:paste',
      'trailmark:url:submit',
    ]);
  });

  it('opens a pasted map url without a second submit', () => {
    const session = createBrowserSession(mapPort());
    session.dispatch({ type: 'url.paste', url: 'map://trip' });
    assert.equal(session.getState().playback.running, true);
    assert.deepEqual(session.takeEffects().map((effect) => effect.name), [
      'trailmark:url:input',
      'trailmark:url:change',
      'trailmark:url:paste',
    ]);
  });

  it('switches codec text without reopening the track', () => {
    const session = createBrowserSession(mapPort());
    session.dispatch({ type: 'url.replace', url: 'map://trip' });
    session.dispatch({ type: 'codec.choose', codec: 'packed' });
    const state = session.getState();
    assert.equal(state.url, 'map://trip.packed');
    assert.equal(state.camera?.generation, 1);
    assert.equal(state.playback.run, 1);
  });

  it('shows packed hex in the bar and keeps the open map', () => {
    const session = createBrowserSession(mapPort());
    session.dispatch({ type: 'url.replace', url: 'map://trip' });
    session.dispatch({ type: 'codec.choose', codec: 'binary' });
    const shown = session.getState();
    assert.equal(shown.url, '01020304');
    assert.equal(shown.bytes, 4);
    assert.equal(shown.codec?.active, 'binary');
    assert.equal(shown.iconSeed, 'seed:map://trip');
    assert.equal(shown.camera?.generation, 1);
    session.dispatch({ type: 'codec.choose', codec: 'packed' });
    assert.equal(session.getState().url, 'map://trip.packed');
    assert.equal(session.getState().camera?.generation, 1);
  });

  it('plays the vehicle along the route while the camera keeps every stop', () => {
    const session = createBrowserSession(mapPort());
    session.dispatch({ type: 'url.replace', url: 'map://trip' });
    session.dispatch({ type: 'playback.clock', now: 1000 });
    assert.equal(session.getState().playback.progress, 0);
    assert.equal(session.getState().playback.parts, 1);
    assert.equal(session.getState().route?.progress, 0);
    session.dispatch({ type: 'playback.step' });
    assert.equal(session.getState().camera?.lng, 1);
    assert.equal(session.getState().camera?.motion, 'fit');
    assert.equal(session.getState().camera?.generation, 1);
    session.dispatch({ type: 'playback.clock', now: 1450 });
    const mid = session.getState();
    assert.equal(mid.camera?.lng, 1);
    assert.ok(mid.route && mid.route.progress > 0 && mid.route.progress < 1);
    session.dispatch({ type: 'playback.clock', now: 1900 });
    const done = session.getState();
    assert.equal(done.playback.running, false);
    assert.equal(done.playback.progress, null);
    assert.equal(done.playback.parts, 0);
    assert.equal(done.playback.index, 1);
    assert.equal(done.route?.progress, 1);
    assert.equal(done.camera?.lng, 1);
  });

  it('holds the copied flag until release, then while the text is unchanged', () => {
    const session = createBrowserSession(mapPort());
    session.dispatch({ type: 'url.input', url: 'map://trip' });
    session.dispatch({ type: 'url.copy' });
    assert.equal(session.getState().copied, true);
    assert.equal(session.getState().copyHold, true);
    session.dispatch({ type: 'url.copy.release' });
    assert.equal(session.getState().copyHold, false);
    assert.equal(session.getState().copied, true);
    session.dispatch({ type: 'url.input', url: 'map://other' });
    assert.equal(session.getState().copied, false);
  });

  it('reports a map url that cannot be decoded', () => {
    const session = createBrowserSession(mapPort());
    session.dispatch({ type: 'url.replace', url: 'map://bad' });
    assert.equal(session.getState().status, 'Map URL could not be opened');
    assert.equal(session.getState().route, null);
    assert.equal(session.getState().playback.running, false);
  });

  it('edits a pad value and stops the cruise', () => {
    const session = createBrowserSession(mapPort());
    session.dispatch({ type: 'url.replace', url: 'map://trip' });
    session.dispatch({ type: 'pad.edit', field: 'stop', value: '2' });
    let state = session.getState();
    assert.equal(state.playback.running, false);
    assert.equal(state.camera?.lng, 4);
    assert.equal(state.pad.lines.find((line) => line.name === 'stop')?.value, '2');
    session.dispatch({ type: 'pad.edit', field: 'zoom', value: '9' });
    assert.equal(session.getState().url, 'map://trip#zoom=9');
    session.dispatch({ type: 'pad.edit', field: 'h3', value: 'cell' });
    session.dispatch({ type: 'pad.edit', field: 'scope', value: 'cell' });
    state = session.getState();
    assert.equal(state.theme, 'light');
    assert.equal(state.camera?.motion, 'fly');
    assert.equal(state.camera?.zoom, 9);
    assert.equal(state.camera?.lat, 9);
    assert.equal(state.camera?.lng, 8);
    assert.equal(state.pad.lines.find((line) => line.name === 'scope')?.value, 'cell');
    assert.equal(state.pad.lines.find((line) => line.name === 'h3')?.value, '9,8,9');
    assert.equal(state.url, 'map://trip#zoom=9/1/8,9');
  });

  it('replaces the address when the theme changes', () => {
    const seeds: string[] = [];
    const port = mapPort();
    port.color = (seed) => {
      seeds.push(seed);
      return '#336699';
    };
    const session = createBrowserSession(port);
    session.dispatch({ type: 'url.replace', url: 'map://trip' });
    session.dispatch({ type: 'pad.edit', field: 'theme', value: 'dark' });
    let state = session.getState();
    assert.equal(state.url, 'map://trip?theme=dark');
    assert.equal(state.theme, 'dark');
    assert.equal(state.route?.color, brightenHex('#336699', 0.62));
    assert.deepEqual(seeds, ['1,2;4,5', '1,2;4,5']);
    session.dispatch({ type: 'pad.edit', field: 'theme', value: 'nope' });
    assert.equal(session.getState().url, 'map://trip?theme=dark');
    session.dispatch({ type: 'pad.edit', field: 'theme', value: 'light' });
    state = session.getState();
    assert.equal(state.url, 'map://trip');
    assert.equal(state.theme, 'light');
    assert.equal(state.route?.color, '#336699');
  });

  it('records the framed camera and steps zoom from that view', () => {
    const session = createBrowserSession(mapPort());
    session.dispatch({ type: 'url.replace', url: 'map://trip' });
    const opened = session.getState();
    session.dispatch({ type: 'camera.frame', lat: 3.5, lng: 2.25, zoom: 7.25 });
    let state = session.getState();
    assert.equal(state.camera?.generation, opened.camera?.generation);
    assert.equal(state.camera?.motion, 'fit');
    assert.equal(state.playback.running, true);
    assert.equal(state.camera?.lat, 3.5);
    assert.equal(state.camera?.lng, 2.25);
    assert.equal(state.camera?.zoom, 7.25);
    assert.equal(state.pad.lines.find((line) => line.name === 'zoom')?.value, '7.25');
    assert.equal(state.url, 'map://trip#zoom=7.25');
    session.dispatch({ type: 'camera.frame', lat: Number.NaN, lng: 1, zoom: 4 });
    session.dispatch({ type: 'pad.edit', field: 'zoom', value: '8' });
    state = session.getState();
    assert.equal(state.camera?.lat, 3.5);
    assert.equal(state.camera?.lng, 2.25);
    assert.equal(state.camera?.zoom, 8);
    assert.equal(state.camera?.motion, 'fly');
    assert.equal(state.playback.running, false);
    assert.equal(state.url, 'map://trip#zoom=8');
    assert.deepEqual(session.takeEffects().map((effect) => effect.name), ['trailmark:url:input']);
  });

  it('rejects a pad edit that is not a choice or a number', () => {
    const session = createBrowserSession(mapPort());
    session.dispatch({ type: 'url.replace', url: 'map://trip' });
    const before = session.getState().camera?.generation;
    session.dispatch({ type: 'pad.edit', field: 'zoom', value: 'far' });
    session.dispatch({ type: 'pad.edit', field: 'h3', value: 'nope' });
    const state = session.getState();
    assert.equal(state.url, 'map://trip');
    assert.equal(state.camera?.zoom, 3);
    assert.equal(state.camera?.lat, 2);
    assert.equal(state.camera?.generation, before);
    assert.equal(state.playback.running, false);
  });

  it('removes the session', () => {
    const session = createBrowserSession(mapPort());
    session.remove();
    assert.throws(() => session.getState(), /removed/);
    assert.throws(() => session.dispatch({ type: 'url.submit' }), /removed/);
    session.remove();
  });

  it('writes a framed zoom into the address and keeps the stops', () => {
    const session = createBrowserSession(mapPort());
    session.dispatch({ type: 'url.replace', url: 'map://trip' });
    session.dispatch({ type: 'camera.frame', lat: 3.5, lng: 2.25, zoom: 11.5 });
    const framed = session.getState();
    assert.equal(framed.url, 'map://trip#zoom=11.5');
    assert.equal(framed.camera?.motion, 'fit');
    assert.equal(framed.playback.running, true);
    assert.equal(framed.route?.points.length, 2);
    session.dispatch({ type: 'pad.edit', field: 'stop', value: '2' });
    session.dispatch({ type: 'camera.frame', lat: 9, lng: 8, zoom: 12 });
    const moved = session.getState();
    assert.equal(moved.url, 'map://trip#zoom=12/1/8,9');
    assert.deepEqual(moved.route?.points, [[1, 2], [8, 9]]);
    assert.equal(moved.pad.lines.find((line) => line.name === 'zoom')?.value, '12');
    assert.equal(moved.pad.lines.find((line) => line.name === 'h3')?.value, '9,8,12');
  });
});
