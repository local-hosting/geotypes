import type { TrailmarkBrowserSession, TrailmarkPadField } from '../types/browser-session.ts';

const fields: readonly TrailmarkPadField[] = ['theme', 'scope', 'stops', 'stop', 'lat', 'lng', 'zoom'];

export type Notes = {
  remove: () => void;
};

/** Numbered map bindings. Each value is a menu you can also type into. */
export function bindNotes(browser: HTMLElement, session: TrailmarkBrowserSession): Notes {
  const root = browser.querySelector('#trailmark-notes');
  if (!(root instanceof HTMLElement)) return { remove() {} };
  let built = '';

  const paint = (): void => {
    const pad = session.getState().pad;
    if (pad.problem) {
      built = '';
      root.replaceChildren(textLine(pad.problem));
      return;
    }
    const key = pad.lines.map((line) => line.name).join(',');
    if (key !== built) {
      built = key;
      root.replaceChildren(...pad.lines.map((line) => fieldRow(line.name)));
    }
    for (const line of pad.lines) syncField(root, line.name, line.value, line.choices);
  };

  const fieldRow = (name: TrailmarkPadField): HTMLParagraphElement => {
    const paragraph = document.createElement('p');
    const label = document.createElement('span');
    label.className = 'note-name';
    label.textContent = name;
    const equals = document.createElement('span');
    equals.className = 'note-eq';
    equals.textContent = '=';
    const input = document.createElement('input');
    input.className = 'note-value';
    input.dataset.field = name;
    input.setAttribute('aria-label', name);
    input.setAttribute('list', `trailmark-note-${name}`);
    input.autocomplete = 'off';
    const list = document.createElement('datalist');
    list.id = `trailmark-note-${name}`;
    const commit = (): void => {
      const field = input.dataset.field;
      if (!isField(field)) return;
      session.dispatch({ type: 'pad.edit', field, value: input.value.trim() });
      const line = session.getState().pad.lines.find((item) => item.name === field);
      if (line) input.value = line.value;
    };
    input.addEventListener('change', commit);
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') commit();
    });
    paragraph.append(label, equals, input, list);
    return paragraph;
  };

  const unsubscribe = session.subscribe(paint);
  paint();
  return { remove: unsubscribe };
}

function syncField(root: HTMLElement, name: TrailmarkPadField, value: string, choices: string[]): void {
  const input = root.querySelector(`input[data-field="${name}"]`);
  const list = root.querySelector(`#trailmark-note-${name}`);
  if (input instanceof HTMLInputElement && document.activeElement !== input) input.value = value;
  if (!(list instanceof HTMLDataListElement)) return;
  list.replaceChildren(...choices.map((choice) => {
    const option = document.createElement('option');
    option.value = choice;
    return option;
  }));
}

function isField(name: string | undefined): name is TrailmarkPadField {
  return fields.some((field) => field === name);
}

function textLine(text: string): HTMLParagraphElement {
  const paragraph = document.createElement('p');
  paragraph.textContent = text;
  return paragraph;
}
