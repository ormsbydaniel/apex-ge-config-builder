import { describe, it, expect } from 'vitest';
import { bandAliases, canonicalizeBandExpression, referencedBands, evaluateSpectralExpression } from '../expression';
import { timeSeriesIndexPresets } from '../bandPresets';

describe('band expressions', () => {
  const aliases = bandAliases(12, ['B01', 'B02', 'B03', 'B04', 'B05', 'B06', 'B07', 'B08']);
  it('canonicalises named aliases to band_N', () => {
    expect(canonicalizeBandExpression('(B08 - B4) / (B08 + band_4)', aliases)).toBe('(band_8 - band_4) / (band_8 + band_4)');
    expect(canonicalizeBandExpression('(band_3 + band_4) / (band_4 - band_3)', aliases)).toBe('(band_3 + band_4) / (band_4 - band_3)');
  });
  it('rejects unknown bands', () => {
    expect(canonicalizeBandExpression('B13 * 2', aliases)).toBeNull();
  });
  it('lists referenced bands', () => {
    expect(referencedBands('(band_8 - band_4) / (band_8 + band_4)')).toEqual([4, 8]);
  });
  it('applies spectral transforms element-wise', () => {
    expect(evaluateSpectralExpression('band * 1000', [0.1, 0.2])).toEqual([100, 200]);
  });
  it('resolves NDVI for Sentinel-2 L2A band count', () => {
    const ndvi = timeSeriesIndexPresets(12).find(p => p.name === 'NDVI')!;
    expect(ndvi.expression).toBe('(band_8 - band_4) / (band_8 + band_4)');
  });
});
