export {
  BRAND_GEOTYPE_DEFAULTS,
  VENUE_GEOTYPE_FALLBACK,
  geotypeForBrand,
} from './crosswalk/brand.js';
export { normalizeGeotypeSlug, resolveGeotypeSlug } from './taxonomy/normalize.js';
export { geotypeSlugForMapping } from './crosswalk/format-mapping.js';
export { makiIconForGeotypeRef, makiIconForSlug } from './crosswalk/maki.js';
export { MAKI_ICON_BY_SLUG } from './generated/maki-icons.js';
export {
  GEOTYPE_SLUGS,
  type GeotypeSlug,
  isKnownGeotypeSlug,
} from './generated/slugs.js';
export {
  GEOTYPE_BY_ACRONYM,
  GEOTYPE_ACRONYM_BY_SLUG,
  type GeotypeAcronym,
  acronymToSlug,
  slugToAcronym,
  isKnownGeotypeAcronym,
} from './generated/acronyms.js';
export {
  FSQ_CATEGORY_ID_BY_SLUG,
  GOOGLE_TYPE_BY_SLUG,
  ESRI_LABEL_BY_SLUG,
  ESRI_CATEGORY_ID_BY_SLUG,
  SCHEMA_ORG_TYPE_BY_SLUG,
} from './generated/provider-categories.js';
export {
  schemaOrgTypeForGeotypeRef,
  schemaOrgTypeForSlug,
  schemaOrgUriForGeotypeRef,
  schemaOrgUriForSlug,
} from './crosswalk/schema-org.js';
export {
  archetypeForAxes,
  geotypeKindForSlug,
  isAssetGeotype,
  isPlaceArchetype,
  PLACE_ARCHETYPE_AXES,
  PLACE_ARCHETYPES,
  PLACE_LAYER_KINDS,
  placeAxesForSlug,
  placeDecorationsForSlug,
  placeScaffoldForGeotypeRef,
  placeScaffoldForSlug,
  suggestBuildingImportForSlug,
  resolvePlaceAxes,
  type GeotypeKind,
  type AuthoringScale,
  type PlaceArchetype,
  type PlaceArchetypeAxes,
  type PlaceAxes,
  type PlaceDecorations,
  type PlaceExtent,
  type PlaceLayerKind,
  type PlaceMovement,
  type PlaceScaffold,
  type PlaceVertical,
  type LinearUnit,
  type SpaceGranularity,
} from './archetype/place-archetype.js';
export { resolveGeotypeRef, type GeotypeRef, type ResolvedGeotype } from './taxonomy/resolve-ref.js';
export {
  geotypeFromFeature,
  partitionFeaturesByGeotype,
  type VenueGeotypeFeature,
} from './taxonomy/venue.js';
export {
  buildGeotypeTaxonomyDiagramArtboards,
  categoryLabelFromId,
  placeLabelFromSlug,
  type GeotypeTaxonomyDiagramArtboard,
  type GeotypeTaxonomyDiagramCategory,
  type GeotypeTaxonomyDiagramPlace,
} from './diagram/taxonomy-diagram.js';
