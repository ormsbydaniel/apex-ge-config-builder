import { describe, it, expect } from 'vitest';
import { getBandNames, cleanBandNames, duplicateBandName } from '../bandNames';

describe('band names on COG data entries', () => {
  it('prefers bandNames over STAC labels', () => {
    expect(getBandNames({ bandNames: ['B02', 'B03'], bandLabels: ['blue', 'green'] })).toEqual(['B02', 'B03']);
    expect(getBandNames({ bandLabels: ['blue', 'green'] })).toEqual(['blue', 'green']);
    expect(getBandNames({})).toEqual([]);
  });
  it('trims to the band count and saves nothing when all empty', () => {
    expect(cleanBandNames([' B02 ', 'B03', 'extra'], 2)).toEqual(['B02', 'B03']);
    expect(cleanBandNames(['B02'], 3)).toEqual(['B02', '', '']);
    expect(cleanBandNames(['', ' '], 2)).toBeUndefined();
  });
  it('reports duplicate names', () => {
    expect(duplicateBandName(['B04', 'B08', 'B04'])).toBe('B04');
    expect(duplicateBandName(['B04', '', ''])).toBeNull();
  });
});
