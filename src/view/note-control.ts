import type { TrailmarkPadField } from '../types/browser-session.ts';

export type NoteControl = 'pair' | 'step' | 'write';

const controls = {
  theme: 'pair',
  scope: 'write',
  stops: 'step',
  stop: 'step',
  h3: 'write',
  zoom: 'step',
} as const satisfies Record<TrailmarkPadField, NoteControl>;

/** How a note line is edited. Pairs are named alternates. Steps are whole numbers. */
export function noteControl(field: TrailmarkPadField): NoteControl {
  return controls[field];
}

/** Next whole number inside the choice bounds, or null when the step does not move. */
export function stepTo(value: string, choices: readonly string[], delta: -1 | 1): string | null {
  const numbers = choices.flatMap((choice) => {
    const number = Number(choice);
    return Number.isInteger(number) ? [number] : [];
  });
  if (numbers.length === 0) return null;
  const current = Number(value);
  if (!Number.isFinite(current)) return null;
  const next = Math.min(Math.max(...numbers), Math.max(Math.min(...numbers), Math.round(current) + delta));
  const text = String(next);
  return text === value.trim() ? null : text;
}
