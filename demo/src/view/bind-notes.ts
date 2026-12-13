import type { TrailmarkBrowserSession, TrailmarkPadField, TrailmarkPadLine } from '../types/browser-session.ts';
import { noteControl, stepTo } from './note-control.ts';

export type Notes = {
  remove: () => void;
};

/** Numbered map bindings. Pairs show both names, counts step, cells are typed. */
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
    const key = pad.lines.map((line) => lineKey(line)).join(',');
    if (key !== built) {
      built = key;
      root.replaceChildren(...pad.lines.map((line) => fieldRow(line)));
    }
    for (const line of pad.lines) syncField(root, line);
  };

  const commit = (field: TrailmarkPadField, value: string, input?: HTMLInputElement): void => {
    session.dispatch({ type: 'pad.edit', field, value: value.trim() });
    const line = session.getState().pad.lines.find((item) => item.name === field);
    if (line && input) input.value = line.value;
  };

  const fieldRow = (line: TrailmarkPadLine): HTMLParagraphElement => {
    const paragraph = document.createElement('p');
    paragraph.dataset.field = line.name;
    const label = document.createElement('span');
    label.className = 'note-name';
    label.textContent = line.name;
    const equals = document.createElement('span');
    equals.className = 'note-eq';
    equals.textContent = '=';
    paragraph.append(label, equals, widget(line, commit));
    return paragraph;
  };

  const unsubscribe = session.subscribe(paint);
  paint();
  return { remove: unsubscribe };
}

function lineKey(line: TrailmarkPadLine): string {
  return noteControl(line.name) === 'pair' ? `${line.name}:${line.choices.join('|')}` : line.name;
}

function widget(
  line: TrailmarkPadLine,
  commit: (field: TrailmarkPadField, value: string, input?: HTMLInputElement) => void,
): HTMLElement {
  const kind = noteControl(line.name);
  if (kind === 'pair') return pairWidget(line, commit);
  if (kind === 'step') return stepWidget(line.name, commit);
  return writeWidget(line.name, commit);
}

function pairWidget(
  line: TrailmarkPadLine,
  commit: (field: TrailmarkPadField, value: string, input?: HTMLInputElement) => void,
): HTMLElement {
  const group = document.createElement('span');
  group.className = 'note-pair';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', line.name);
  for (const choice of line.choices) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.choice = choice;
    button.textContent = choice;
    button.addEventListener('click', () => commit(line.name, choice));
    group.append(button);
  }
  return group;
}

function stepWidget(
  name: TrailmarkPadField,
  commit: (field: TrailmarkPadField, value: string, input?: HTMLInputElement) => void,
): HTMLElement {
  const group = document.createElement('span');
  group.className = 'note-step';
  const input = numberInput(name);
  group.append(stepButton(name, -1, input, commit), input, stepButton(name, 1, input, commit));
  input.addEventListener('change', () => commit(name, input.value, input));
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') commit(name, input.value, input);
  });
  return group;
}

function stepButton(
  name: TrailmarkPadField,
  delta: -1 | 1,
  input: HTMLInputElement,
  commit: (field: TrailmarkPadField, value: string, input?: HTMLInputElement) => void,
): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.step = String(delta);
  button.textContent = delta < 0 ? '−' : '+';
  button.setAttribute('aria-label', `${delta < 0 ? 'Lower' : 'Raise'} ${name}`);
  button.addEventListener('click', () => {
    const next = stepTo(input.value, readChoices(input), delta);
    if (next) commit(name, next, input);
  });
  return button;
}

function writeWidget(
  name: TrailmarkPadField,
  commit: (field: TrailmarkPadField, value: string, input?: HTMLInputElement) => void,
): HTMLInputElement {
  const input = document.createElement('input');
  input.className = 'note-write';
  input.setAttribute('aria-label', name);
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.addEventListener('change', () => commit(name, input.value, input));
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') commit(name, input.value, input);
  });
  return input;
}

function numberInput(name: TrailmarkPadField): HTMLInputElement {
  const input = document.createElement('input');
  input.className = 'note-count';
  input.setAttribute('aria-label', name);
  input.inputMode = 'numeric';
  input.autocomplete = 'off';
  return input;
}

function readChoices(input: HTMLInputElement): string[] {
  const raw = input.dataset.choices ?? '';
  return raw ? raw.split('|') : [];
}

function syncField(root: HTMLElement, line: TrailmarkPadLine): void {
  const row = root.querySelector(`p[data-field="${line.name}"]`);
  if (!(row instanceof HTMLElement)) return;
  const kind = noteControl(line.name);
  if (kind === 'pair') {
    for (const button of row.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', button.dataset.choice === line.value ? 'true' : 'false');
    }
    return;
  }
  const input = row.querySelector('input');
  if (input instanceof HTMLInputElement && document.activeElement !== input) input.value = line.value;
  if (!(input instanceof HTMLInputElement) || kind !== 'step') return;
  input.dataset.choices = line.choices.join('|');
  for (const button of row.querySelectorAll('button')) {
    const delta = button.dataset.step === '-1' ? -1 : 1;
    button.disabled = stepTo(line.value, line.choices, delta) == null;
  }
}

function textLine(text: string): HTMLParagraphElement {
  const paragraph = document.createElement('p');
  paragraph.textContent = text;
  return paragraph;
}
