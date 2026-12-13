import { createTrail, trailToUrl } from '../../src/trail.ts';
import { stumbleStops } from './stumble-route.ts';

const STEP_MS = 800;

/** A short cruise the address bar can open immediately. */
export function sampleMapUrl(): string {
  const stops: [[number, number], number][] = [
    [[-74.006, 40.7128], 12],
    [[-73.99, 40.73], 13],
    [[-73.965, 40.782], 13],
    [[-73.973, 40.764], 14],
  ];
  const waypoints = stops.map(([position, zoom]) => ({ position, view: { zoom } }));
  return trailToUrl(createTrail(waypoints, { id: 'trailmark', stepMs: STEP_MS, theme: 'light' }));
}

/** A new map link. Each call walks a different place, so the address-bar mark changes with it. */
export function stumbleMapUrl(random: () => number = Math.random): string {
  const stops = stumbleStops(random);
  const waypoints = stops.map((stop) => ({ position: [stop.lng, stop.lat] as [number, number], view: { zoom: stop.zoom } }));
  return trailToUrl(createTrail(waypoints, { id: 'trailmark', stepMs: STEP_MS, theme: stops[0]?.theme ?? 'light' }));
}
