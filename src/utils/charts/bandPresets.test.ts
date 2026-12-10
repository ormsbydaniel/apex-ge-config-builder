import { describe, it, expect } from 'vitest';
import { bandExpressionRef, timeSeriesIndexPresets } from './bandPresets';

describe('band references in formulas', () => {
  it('uses the saved band name, falling back to band_N', () => {
    expect(bandExpressionRef(2, ['B01', 'B02'])).toBe('[B02]');
    expect(bandExpressionRef(3, ['B01', 'B02'])).toBe('[band_3]');
  });
  it('builds index presets from band names when set', () => {
    const names = ['B01','B02','B03','B04','B05','B06','B07','B08'];
    const ndvi = timeSeriesIndexPresets(8, names).find(p => p.available && p.expression.includes('[B08]'));
    expect(ndvi?.expression).toMatch(/^\(\[B08\] - \[B04\]\)/);
  });
});
