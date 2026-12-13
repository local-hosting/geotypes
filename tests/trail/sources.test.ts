import { describe, expect, it } from 'vitest';

import { createTrail, readTrail, toWaypoints } from '../../src/trail.js';

describe('waypoint sources', () => {
  it('reads coordinates, lng/lat objects, and cameras', () => {
    expect(toWaypoints([-74, 40.7])).toEqual([{ position: [-74, 40.7] }]);
    expect(toWaypoints([[-74, 40.7], { lng: -73.9, lat: 40.8 }, { longitude: 1, latitude: 2 }])).toEqual([
      { position: [-74, 40.7] },
      { position: [-73.9, 40.8] },
      { position: [1, 2] },
    ]);
    expect(toWaypoints({ center: [-74, 40.7], zoom: 12, pitch: 30, bearing: 10 })).toEqual([
      { position: [-74, 40.7], view: { zoom: 12, pitch: 30, bearing: 10 } },
    ]);
  });

  it('reads GeoJSON features, keeping known properties as fields and the rest as props', () => {
    const waypoints = toWaypoints({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [-74, 40.7] },
          properties: { name: 'Pier', geotype: 'cafe', zoom: 14, rating: 5 },
        },
        { type: 'Feature', geometry: { type: 'LineString', coordinates: [[0, 0], [1, 1]] }, properties: null },
        { type: 'Feature', geometry: null, properties: {} },
      ],
    });
    expect(waypoints).toEqual([
      { position: [-74, 40.7], label: 'Pier', geotype: 'cafe', view: { zoom: 14 }, props: { rating: 5 } },
      { position: [0, 0] },
      { position: [1, 1] },
    ]);
  });

  it('spaces untimed waypoints by stepMs', () => {
    const trail = createTrail([[0, 0], [1, 1], [2, 2]], { id: 'walk', stepMs: 500, ease: 'smooth' });
    expect(trail.waypoints.map((point) => point.at)).toEqual([0, 500, 1000]);
    expect(trail).toMatchObject({ version: 1, id: 'walk', ease: 'smooth' });
  });

  it('rejects malformed trails', () => {
    const base = { version: 1, id: 'x', waypoints: [{ position: [0, 0] }] };
    expect(() => readTrail({ ...base, version: 2 })).toThrow('Unsupported trail version');
    expect(() => readTrail({ ...base, ease: 'bounce' })).toThrow('Trail ease is unknown');
    expect(() => readTrail({ ...base, waypoints: [{ position: [200, 0] }] })).toThrow('longitude is out of range');
    expect(() => readTrail({ ...base, waypoints: [{ position: [0, 0], view: { zoom: 30 } }] })).toThrow('zoom is out of range');
    expect(() => readTrail({ ...base, waypoints: [{ position: [0, 0], at: 5 }, { position: [0, 0], at: 1 }] }))
      .toThrow('time order');
  });
});
