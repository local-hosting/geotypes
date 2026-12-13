import { isLand } from './land-masses.ts';
import { STUMBLE_PLACES } from './stumble-places.ts';

/** One camera stop on a stumbled route. */
export type StumbleStop = {
  lng: number;
  lat: number;
  zoom: number;
  theme: 'light' | 'dark';
};

const MIN_STOPS = 1;
const MAX_STOPS = 6;
const MIN_ZOOM = 9;
const MAX_ZOOM = 12;
/** Step length at MAX_ZOOM. Each zoom level out doubles it so a fitted route lands near the stop zoom. */
const BASE_STEP = 0.015;
const STEP_SPREAD = 0.05;

/** A short walk on land out of a city. The same random sequence always walks the same route. */
export function stumbleStops(random: () => number = Math.random): StumbleStop[] {
  const count = MIN_STOPS + Math.floor(random() * (MAX_STOPS - MIN_STOPS + 1));
  const theme = random() < 0.5 ? 'light' : 'dark';
  const place = STUMBLE_PLACES[Math.floor(random() * STUMBLE_PLACES.length)];
  if (!place) throw new Error('stumble place is missing');
  let [, lng, lat] = place;
  let heading = random() * Math.PI * 2;
  const zoom = MIN_ZOOM + Math.floor(random() * (MAX_ZOOM - MIN_ZOOM + 1));
  const step = (BASE_STEP + random() * STEP_SPREAD) * 2 ** (MAX_ZOOM - zoom);
  const stops: StumbleStop[] = [];
  for (let index = 0; index < count; index += 1) {
    stops.push({ lng: round5(lng), lat: round5(lat), zoom, theme });
    heading += (random() - 0.5) * 1.4;
    const distance = step * (0.7 + random() * 0.6);
    const next = stepOntoLand(lng, lat, heading, distance);
    lng = next.lng;
    lat = next.lat;
    heading = next.heading;
  }
  return stops;
}

function stepOntoLand(
  lng: number,
  lat: number,
  heading: number,
  distance: number,
): { lng: number; lat: number; heading: number } {
  for (const turn of [0, Math.PI]) {
    for (const scale of [1, 0.5]) {
      const next = propose(lng, lat, heading + turn, distance * scale);
      if (!isLand(next.lng, next.lat)) continue;
      return { lng: next.lng, lat: next.lat, heading: heading + turn };
    }
  }
  return { lng, lat, heading };
}

function propose(lng: number, lat: number, heading: number, distance: number): { lng: number; lat: number } {
  const nextLat = clamp(lat + Math.sin(heading) * distance, -60, 60);
  const scale = Math.max(0.2, Math.cos((nextLat * Math.PI) / 180));
  const nextLng = wrapLng(lng + (Math.cos(heading) * distance) / scale);
  return { lng: nextLng, lat: nextLat };
}

function round5(value: number): number {
  return Math.round(value * 1e5) / 1e5;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function wrapLng(value: number): number {
  return ((value + 180) % 360 + 360) % 360 - 180;
}
