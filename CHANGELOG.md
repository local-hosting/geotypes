# Changelog

## Unreleased

- The `demo/` browser depends on the published `@local-hosting/waystone` package and imports only its public exports
- **`@local-hosting/trailmark/trail`**: a trail is an ordered list of waypoints (position, optional time, geotype, label, view hints, props). `createTrail` accepts GeoJSON, coordinates, markers, and cameras; `trailToUrl` / `decodeTrail` write and read `map://` links (new `tm1` codec, geotypes as catalog acronyms); `trailToBytes` gives the radio frame body. `tm1` is the only code a `map://` link carries, with codec byte 1. Adds `h3-js` as a dependency
- Source, data, and tooling regrouped by concern (`data/catalog/`, `data/crosswalk/`, `proto/generated/`, `tools/`); published subpaths are unchanged

## 0.3.0

- **Breaking:** package renamed from `@local-hosting/geotypes` to **`@local-hosting/trailmark`**; the taxonomy is imported from **`@local-hosting/trailmark/places`** (same API). There is no root export yet.
- `./generated/*` protobuf exports are unchanged; `js-yaml` is now a devDependency
- Maki icon names for venue slugs (`makiIconForSlug`, `makiIconForGeotypeRef`)
- The map:// browser ships as the private `demo/` workspace (`yarn demo`)

## 0.2.0

- **Breaking:** `placeDecorationsForSlug` returns **`events`** instead of `situations`; archetype rules and category yaml use an `events:` key
- **`suggest_building_import`** map on `place-archetype-rules.yml` (per archetype); synced onto `GEOTYPE_LAYOUT_META_BY_SLUG` and exported as **`suggestBuildingImportForSlug`**
