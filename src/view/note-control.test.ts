import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { noteControl, stepTo } from './note-control.ts';

describe('note control', () => {
  it('shows named alternates as a pair and counts as a step', () => {
    assert.equal(noteControl('theme'), 'pair');
    assert.equal(noteControl('stops'), 'step');
    assert.equal(noteControl('stop'), 'step');
    assert.equal(noteControl('zoom'), 'step');
    assert.equal(noteControl('h3'), 'write');
    assert.equal(noteControl('scope'), 'write');
  });

  it('steps whole numbers inside the offered bounds', () => {
    const zoom = ['2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18'];
    assert.equal(stepTo('12', zoom, 1), '13');
    assert.equal(stepTo('12.4', zoom, -1), '11.4');
    assert.equal(stepTo('11.5143', zoom, 1), '12.5143');
    assert.equal(stepTo('2', zoom, -1), null);
    assert.equal(stepTo('18', zoom, 1), null);
    assert.equal(stepTo('far', zoom, 1), null);
    assert.equal(stepTo('4', [], 1), null);
  });
});
