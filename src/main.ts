import { bindMapStage } from './map-stage.ts';
import { sampleMapUrl } from './sample-url.ts';
import { bindUrlBar } from './url-bar.ts';
import { loadWaykit } from './waykit.ts';

const browser = document.querySelector('#trailmark-browser');
if (!(browser instanceof HTMLElement)) {
  throw new Error('Trailmark browser is missing');
}

await loadWaykit();
bindMapStage(browser);
bindUrlBar(browser).setUrl(sampleMapUrl());
