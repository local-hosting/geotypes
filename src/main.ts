import { createBrowserSession } from './session/create-browser-session.ts';
import { waystoneMapPort } from './session/waystone-map-port.ts';
import { sampleMapUrl } from './sample-url.ts';
import { bindMapStage } from './view/bind-map-stage.ts';
import { bindNotes } from './view/bind-notes.ts';
import { bindUrlBar } from './view/bind-url-bar.ts';
import { loadWaykit } from './waykit.ts';

const browser = document.querySelector('#trailmark-browser');
if (!(browser instanceof HTMLElement)) {
  throw new Error('Trailmark browser is missing');
}

const session = createBrowserSession(waystoneMapPort);
await loadWaykit();
bindUrlBar(browser, session);
bindNotes(browser, session);
bindMapStage(browser, session);
session.dispatch({ type: 'url.replace', url: sampleMapUrl() });
