/** One arc of the Go button, from the top, clockwise, as a fraction of the circle. */

const CENTER = 16;
const RADIUS = 11;

export type RingSegment = {
  track: string;
  value: string;
};

export function ringSegments(parts: number, progress: number): RingSegment[] {
  const count = Math.max(1, Math.floor(parts));
  const gap = count === 1 ? 0 : Math.min(0.08, 0.28 / count);
  const sweep = (1 - gap * count) / count;
  const played = Math.min(1, Math.max(0, progress));
  return Array.from({ length: count }, (_, index) => {
    const start = index * (sweep + gap);
    const filled = Math.min(1, Math.max(0, played * count - index));
    return {
      track: arcPath(start, start + sweep),
      value: filled <= 0 ? '' : arcPath(start, start + sweep * filled),
    };
  });
}

function arcPath(from: number, to: number): string {
  const span = to - from;
  if (span <= 0.0001) return '';
  if (span >= 0.999) return fullCircle(from);
  const [x1, y1] = point(from);
  const [x2, y2] = point(to);
  const large = span > 0.5 ? 1 : 0;
  return `M ${x1} ${y1} A ${RADIUS} ${RADIUS} 0 ${large} 1 ${x2} ${y2}`;
}

function fullCircle(from: number): string {
  const [x, y] = point(from);
  const [mx, my] = point(from + 0.5);
  return `M ${x} ${y} A ${RADIUS} ${RADIUS} 0 1 1 ${mx} ${my} A ${RADIUS} ${RADIUS} 0 1 1 ${x} ${y}`;
}

function point(turn: number): [string, string] {
  const angle = turn * Math.PI * 2 - Math.PI / 2;
  return [place(CENTER + RADIUS * Math.cos(angle)), place(CENTER + RADIUS * Math.sin(angle))];
}

function place(value: number): string {
  return value.toFixed(2);
}
