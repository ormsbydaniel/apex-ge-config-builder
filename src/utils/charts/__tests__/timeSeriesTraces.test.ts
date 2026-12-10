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

describe('band trace colours', () => {
  it('gives each new band its own explicit colour', async () => {
    const { addBandTrace, assignBandRefs } = await import('../timeSeriesTraces');
    const first = assignBandRefs([{ name: 'Value', type: 'scatter', y: 'band_1' }], 'band_1');
    const two = addBandTrace(first, 4);
    const colours = two.map(t => t.line?.color);
    expect(colours[0]).toBeTruthy();
    expect(colours[1]).toBeTruthy();
    expect(colours[0]).not.toBe(colours[1]);
    expect(two[1].marker?.color).toBe(colours[1]);
  });
});

import { toggleBandTrace as tbt, bandDisplayName as bdn } from '../timeSeriesTraces';
describe('band toggle list', () => {
  it('names bands from data-entry names, falling back to Band N', () => {
    expect(bdn(1, ['Blue'])).toBe('Blue');
    expect(bdn(4, ['Blue'])).toBe('Band 4');
  });
  it('switching a band on adds one named trace, off removes it', () => {
    const on = tbt([], 2, true, ['Blue', 'Green']);
    expect(on).toHaveLength(1);
    expect(on[0]).toMatchObject({ name: 'Green', y: 'band_2' });
    expect(tbt(on, 2, true, ['Blue', 'Green'])).toHaveLength(1);
    expect(tbt(on, 2, false, ['Blue', 'Green'])).toHaveLength(0);
  });
});
