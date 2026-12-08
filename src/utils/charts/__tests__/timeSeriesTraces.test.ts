import { describe, it, expect } from 'vitest';
import { addBandTrace, assignBandRefs, normaliseBandRef } from '../timeSeriesTraces';

describe('time-series traces', () => {
  it('normalises numeric band references to band_N and keeps names', () => {
    expect(normaliseBandRef(4)).toBe('band_4');
    expect(normaliseBandRef('4')).toBe('band_4');
    expect(normaliseBandRef('B04')).toBe('B04');
    expect(normaliseBandRef(undefined, 'band_2')).toBe('band_2');
  });
  it('gives each band trace its own y and leaves expression traces alone', () => {
    const out = assignBandRefs([{ name: 'a' }, { name: 'b', y: 'band_8' }, { name: 'e', expression: '[band_1]' }], 'band_3');
    expect(out[0].y).toBe('band_3');
    expect(out[1].y).toBe('band_8');
    expect(out[2].y).toBeUndefined();
  });
  it('adds the next unused band', () => {
    const out = addBandTrace([{ name: 'Band 1', y: 'band_1' }], 4);
    expect(out).toHaveLength(2);
    expect(out[1].y).toBe('band_2');
  });
});
