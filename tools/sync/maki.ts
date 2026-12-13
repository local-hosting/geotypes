#!/usr/bin/env node --import tsx
/** Regenerate data/crosswalk/maki-by-slug.yml and src/generated/maki-icons.ts */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

import { loadFeatureCatalog } from './feature-catalog.ts';

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const namesPath = path.join(pkgRoot, 'data', 'crosswalk', 'maki-icon-names.txt');
const yamlPath = path.join(pkgRoot, 'data', 'crosswalk', 'maki-by-slug.yml');
const outPath = path.join(pkgRoot, 'src', 'generated', 'maki-icons.ts');

/** Slugs whose Maki icon is not the hyphenated slug. */
const ALIAS: Record<string, string> = {
  amusement_park: 'amusement-park',
  art_gallery: 'art-gallery',
  bakery: 'bakery',
  barbershop: 'hairdresser',
  bed_breakfast: 'lodging',
  bowling_alley: 'bowling-alley',
  brewery: 'beer',
  bus_stop: 'bus',
  campground: 'campsite',
  car_repair: 'car-repair',
  car_wash: 'car',
  charging_station: 'charging-station',
  church: 'place-of-worship',
  city_hall: 'town-hall',
  clothing_store: 'clothing-store',
  convenience_store: 'convenience',
  dog_park: 'dog-park',
  fast_food_restaurant: 'fast-food',
  fire_station: 'fire-station',
  furniture_store: 'furniture',
  gas_station: 'fuel',
  gas_station_facility: 'fuel',
  golf_course: 'golf',
  grocery_store: 'grocery',
  hardware_store: 'hardware',
  heliport: 'heliport',
  hotel: 'lodging',
  ice_cream_shop: 'ice-cream',
  jewelry_store: 'jewelry-store',
  light_rail_station: 'rail-light',
  liquor_store: 'alcohol-shop',
  motel: 'lodging',
  parking_garage: 'parking-garage',
  parking_lot: 'parking',
  place_of_worship: 'place-of-worship',
  police_station: 'police',
  post_office: 'post',
  public_park: 'park',
  subway_station: 'rail-metro',
  theme_park: 'amusement-park',
  train_station: 'rail',
  truck_stop: 'warehouse',
  university: 'college',
};

function loadNames(): Set<string> {
  const names = fs
    .readFileSync(namesPath, 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));
  return new Set(names);
}

function iconFor(slug: string, names: Set<string>, explicit: string | undefined): string | null {
  if (explicit && names.has(explicit)) return explicit;
  const alias = ALIAS[slug];
  if (alias && names.has(alias)) return alias;
  const hyphenated = slug.replaceAll('_', '-');
  if (names.has(hyphenated)) return hyphenated;
  if (slug.endsWith('_restaurant') && names.has('restaurant')) return 'restaurant';
  if (slug.endsWith('_park') && names.has('park')) return 'park';
  return null;
}

function main(): void {
  const names = loadNames();
  const bySlug = new Map<string, string>();

  for (const entry of loadFeatureCatalog(pkgRoot)) {
    const row = entry.feature as { name?: string; mappings?: Record<string, unknown> };
    const slug = typeof row.name === 'string' ? row.name.trim().toLowerCase() : '';
    if (!slug) continue;
    const raw = row.mappings?.maki;
    const explicit = typeof raw === 'string' && raw.trim() && raw !== 'null' ? raw.trim() : undefined;
    const icon = iconFor(slug, names, explicit);
    if (icon) bySlug.set(slug, icon);
  }

  const slugs = [...bySlug.keys()].sort();
  const yaml = [
    '# Geotype slug → Mapbox Maki icon name (https://github.com/mapbox/maki)',
    '# Regenerate: yarn sync:maki',
    '',
    ...slugs.map((slug) => `${slug}: ${bySlug.get(slug)}`),
    '',
  ].join('\n');
  fs.writeFileSync(yamlPath, yaml);

  const lines = [
    '/**',
    ' * Geotype slug → Mapbox Maki icon name — synced from data/crosswalk/maki-by-slug.yml',
    ' * Regenerate: yarn sync:maki',
    ' */',
    '',
    'export const MAKI_ICON_BY_SLUG = {',
    ...slugs.map((slug) => `  '${slug}': '${bySlug.get(slug)}',`),
    '} as const;',
    '',
  ];
  fs.writeFileSync(outPath, lines.join('\n'));
  console.log(`synced maki → ${outPath} (${slugs.length} slugs)`);
}

main();
