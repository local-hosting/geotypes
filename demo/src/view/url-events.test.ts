import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mapUrlEvents, publishMapUrl } from './url-events.ts';

describe('map url events', () => {
  it('keeps every address-bar event under trailmark:url', () => {
    const names = [
      mapUrlEvents.input,
      mapUrlEvents.change,
      mapUrlEvents.submit,
      mapUrlEvents.copy,
      mapUrlEvents.paste,
    ];
    for (const name of names) {
      assert.equal(name.startsWith(`${mapUrlEvents.namespace}:`), true);
    }
  });

  it('publishes the url that was typed', () => {
    const target = new EventTarget();
    let seen = '';
    target.addEventListener(mapUrlEvents.submit, (event) => {
      seen = (event as CustomEvent<{ url: string }>).detail.url;
    });
    publishMapUrl(mapUrlEvents.submit, 'map://replay/trail1.abc', target);
    assert.equal(seen, 'map://replay/trail1.abc');
  });
});
