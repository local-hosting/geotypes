# @local-hosting/trailmark

Geolocation reference without UI: the open POI taxonomy (formerly `@local-hosting/geotypes`) and the `map://` wire format.

## Layout

```text
data/venue/features.yml         Places (venues people occupy or travel along)
data/resource/features.yml      Equipment and conveyance
data/category/                  Category YAML
data/place-archetype-rules.yml  Authoring-scale defaults + slug overrides
proto/                          geospatial.proto + tags.proto
generated/                      protoc output (`yarn generate`)
cli/                            Taxonomy maintenance CLI
scripts/                        Sync helpers
src/places/                     Taxonomy runtime (slugs, acronyms, providers, archetypes)
demo/                           map:// browser (private workspace)
```

## Commands

```bash
yarn install
yarn generate   # proto → generated/
yarn sync       # slugs, acronyms, providers, format mappings, place archetypes
yarn check      # vendor-neutral guard + typecheck + tests
yarn viz        # taxonomy diagram at http://localhost:5175
```

`yarn viz` needs a sibling [`@westlane/isocanvas`](https://github.com/westlane/isocanvas) at `../../westlane/isocanvas`, or set `ISOCANVAS_ROOT`.

## Exports

| Subpath | Purpose |
| --- | --- |
| `@local-hosting/trailmark/places` | Slugs, acronyms, provider maps, place scaffolds |
| `@local-hosting/trailmark/generated/*` | Protobuf modules |

```typescript
import { placeScaffoldForSlug, isAssetGeotype } from '@local-hosting/trailmark/places';

placeScaffoldForSlug('shopping_mall');
isAssetGeotype('stop_sign'); // true — point assets have no place scaffold
```
