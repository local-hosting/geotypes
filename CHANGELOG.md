# Changelog

## Unreleased

- **`@local-hosting/trailmark/replay`**: the `map://` replay codec (wsr2/wsr3/wsr4 tokens, region and scope-cell link hosts), moved here from waystone with identical output; adds `h3-js` as a dependency
- Source, data, and tooling regrouped by concern (`data/catalog/`, `data/crosswalk/`, `proto/generated/`, `tools/`); published subpaths are unchanged

## 0.3.0

- **Breaking:** package renamed from `@local-hosting/geotypes` to **`@local-hosting/trailmark`**; the taxonomy is imported from **`@local-hosting/trailmark/places`** (same API). There is no root export yet.
- `./generated/*` protobuf exports are unchanged; `js-yaml` is now a devDependency
- Maki icon names for venue slugs (`makiIconForSlug`, `makiIconForGeotypeRef`)
- The map:// browser ships as the private `demo/` workspace (`yarn demo`)

## 0.2.0

- **Breaking:** `placeDecorationsForSlug` returns **`events`** instead of `situations`; archetype rules and category yaml use an `events:` key
- **`suggest_building_import`** map on `place-archetype-rules.yml` (per archetype); synced onto `GEOTYPE_LAYOUT_META_BY_SLUG` and exported as **`suggestBuildingImportForSlug`**
