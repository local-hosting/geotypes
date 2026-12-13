# @local-hosting/trailmark

Geolocation reference without UI: the open POI taxonomy (formerly `@local-hosting/geotypes`) and `map://` waypoint trails.

## Layout

```text
data/catalog/venue.yml      Places (venues people occupy or travel along)
data/catalog/resource.yml   Equipment and conveyance
data/category/              Category YAML
data/crosswalk/             Maki and schema.org slug maps
data/archetype-rules.yml    Authoring-scale defaults + slug overrides
proto/                      geospatial.proto + tags.proto; protoc output in proto/generated/
src/taxonomy/               Slug normalizing and ref resolution
src/crosswalk/              Brand, format, Maki, and schema.org lookups
src/archetype/              Place scaffolds and archetype axes
src/diagram/                Taxonomy diagram model
src/trail/                  map:// trails: wsr5 codec, waypoint sources, link hosts; legacy/ reads wsr1–wsr4
src/generated/              `yarn sync` output and the H3 → region table (do not edit)
tools/sync/                 Data → src/generated
tools/proto/, tools/category/  Maintenance CLIs (`yarn proto`, `yarn category`)
viz/                        Taxonomy diagram (`yarn viz`)
demo/                       map:// browser (private workspace)
```

## Commands

```bash
yarn install
yarn generate   # proto → proto/generated/
yarn sync       # slugs, acronyms, providers, format mappings, place archetypes
yarn check      # vendor-neutral guard + typecheck + tests
yarn viz        # taxonomy diagram at http://localhost:5175
```

`yarn viz` needs a sibling [`@westlane/isocanvas`](https://github.com/westlane/isocanvas) at `../../westlane/isocanvas`, or set `ISOCANVAS_ROOT`.

## Exports

| Subpath | Purpose |
| --- | --- |
| `@local-hosting/trailmark/places` | Slugs, acronyms, provider maps, place scaffolds |
| `@local-hosting/trailmark/trail` | Waypoint trails from any markers, and their `map://` links |
| `@local-hosting/trailmark/generated/*` | Protobuf modules |

```typescript
import { placeScaffoldForSlug, isAssetGeotype } from '@local-hosting/trailmark/places';

placeScaffoldForSlug('shopping_mall');
isAssetGeotype('stop_sign'); // true — point assets have no place scaffold
```

```typescript
import { createTrail, decodeTrail, trailToUrl } from '@local-hosting/trailmark/trail';

const trail = createTrail(geojson, { id: 'tour', stepMs: 800 }); // GeoJSON, [lng, lat], cameras, markers
const url = trailToUrl(trail); // map://ny.us/…
decodeTrail(url); // also opens older wsr1–wsr4 camera links
```
