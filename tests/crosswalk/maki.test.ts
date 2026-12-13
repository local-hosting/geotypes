import { describe, expect, it } from 'vitest';
import { MAKI_ICON_BY_SLUG } from '../../src/generated/maki-icons.js';
import { makiIconForGeotypeRef, makiIconForSlug } from '../../src/crosswalk/maki.js';

describe('@local-hosting/trailmark/places maki crosswalk', () => {
  it('maps roadside slugs to Maki icon names', () => {
    expect(MAKI_ICON_BY_SLUG.gas_station).toBe('fuel');
    expect(MAKI_ICON_BY_SLUG.cafe).toBe('cafe');
    expect(MAKI_ICON_BY_SLUG.restaurant).toBe('restaurant');
    expect(MAKI_ICON_BY_SLUG.convenience_store).toBe('convenience');
    expect(MAKI_ICON_BY_SLUG.hotel).toBe('lodging');
    expect(MAKI_ICON_BY_SLUG.motel).toBe('lodging');
    expect(MAKI_ICON_BY_SLUG.truck_stop).toBe('warehouse');
    expect(MAKI_ICON_BY_SLUG.charging_station).toBe('charging-station');
    expect(MAKI_ICON_BY_SLUG.city_hall).toBe('town-hall');
  });

  it('resolves a slug or acronym and misses unknown types', () => {
    expect(makiIconForSlug('gas_station')).toBe('fuel');
    expect(makiIconForGeotypeRef('ASG')).toBe('fuel');
    expect(makiIconForSlug('not_a_real_type')).toBeNull();
    expect(makiIconForGeotypeRef('ZZZ')).toBeNull();
  });
});
