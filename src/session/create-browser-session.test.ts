import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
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
      return { active: 'snapshot', snapshot: url, packed: `${url}.packed` };
    },
    iconSeed: (url) => `seed:${url}`,
    color: () => '#336699',
    frames: (url) => {
      if (url.includes('bad')) throw new Error('bad map');
      if (url.includes('empty')) return [];
      return stops;
    },
    scope: () => 'cell',
    cellCenter: (cell) => (cell === 'cell' ? { lat: 9, lng: 8 } : null),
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
    assert.equal(state.status, '');
    assert.deepEqual(state.route?.points, [[1, 2], [4, 5]]);
    assert.equal(state.route?.color, '#336699');
    assert.equal(state.camera?.generation, 1);
    assert.equal(state.camera?.lng, 1);
    assert.equal(state.playback.running, true);
    assert.equal(state.playback.progress, null);
    assert.deepEqual(session.takeEffects().map((effect) => effect.name), [
      'trailmark:url:input',
      'trailmark:url:change',
    ]);
    assert.deepEqual(session.takeEffects(), []);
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

  it('advances the ring from the clock and the camera from each step', () => {
    const session = createBrowserSession(mapPort());
    session.dispatch({ type: 'url.replace', url: 'map://trip' });
    session.dispatch({ type: 'playback.clock', now: 1000 });
    assert.equal(session.getState().playback.progress, 0);
    assert.equal(session.getState().playback.parts, 1);
    session.dispatch({ type: 'playback.step' });
    assert.equal(session.getState().camera?.lng, 4);
    assert.equal(session.getState().camera?.generation, 2);
    session.dispatch({ type: 'playback.clock', now: 1900 });
    const done = session.getState().playback;
    assert.equal(done.running, false);
    assert.equal(done.progress, null);
    assert.equal(done.parts, 0);
    assert.equal(done.index, 1);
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
    session.dispatch({ type: 'pad.edit', field: 'lat', value: '12 N' });
    session.dispatch({ type: 'pad.edit', field: 'theme', value: 'dark' });
    session.dispatch({ type: 'pad.edit', field: 'theme', value: 'nope' });
    session.dispatch({ type: 'pad.edit', field: 'scope', value: 'cell' });
    state = session.getState();
    assert.equal(state.theme, 'dark');
    assert.equal(state.camera?.zoom, 9);
    assert.equal(state.camera?.lat, 9);
    assert.equal(state.camera?.lng, 8);
    assert.equal(state.pad.lines.find((line) => line.name === 'scope')?.value, 'cell');
  });

  it('rejects a pad edit that is not a choice or a number', () => {
    const session = createBrowserSession(mapPort());
    session.dispatch({ type: 'url.replace', url: 'map://trip' });
    const before = session.getState().camera?.generation;
    session.dispatch({ type: 'pad.edit', field: 'zoom', value: 'far' });
    const state = session.getState();
    assert.equal(state.camera?.zoom, 3);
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
});
