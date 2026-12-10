import { describe, it, expect } from 'vitest';
import { bandAliases, canonicalizeBandExpression, evaluateSpectralExpression, SPECTRAL_EXPRESSION_PRESETS } from '../expression';
import { timeSeriesIndexPresets } from '../bandPresets';

describe('band expressions', () => {
  const aliases = bandAliases(12, ['B01', 'B02', 'B03', 'B04', 'B05', 'B06', 'B07', 'B08']);
  it('accepts numeric, band_N and exact band names without rewriting them', () => {
    expect(canonicalizeBandExpression('([B08]-[4])/([B08]+[band_4])', aliases)).toBe('([B08] - [4]) / ([B08] + [band_4])');
  });
  it('treats band names as case-sensitive and exact', () => {
    expect(canonicalizeBandExpression('[B4] * 2', aliases)).toBeNull();
    expect(canonicalizeBandExpression('[b04] * 2', aliases)).toBeNull();
  });
  it('rejects unknown bands and unbracketed names', () => {
    expect(canonicalizeBandExpression('[band_13] * 2', aliases)).toBeNull();
    expect(canonicalizeBandExpression('B08 * 2', aliases)).toBeNull();
  });
  it('pixel values: [value] is the pixel value and [band] the 1-based band number', () => {
    expect(evaluateSpectralExpression('[value] * 1000', [0.1, 0.2])).toEqual([100, 200]);
    expect(evaluateSpectralExpression('[band]', [5, 5, 5])).toEqual([1, 2, 3]);
    expect(SPECTRAL_EXPRESSION_PRESETS.map(p => p.expression)).toEqual(['[value] / 10000', '[value] * 100', '[value] * 1000']);
  });
  it('resolves NDVI for Sentinel-2 L2A band count with bracketed bands', () => {
    const ndvi = timeSeriesIndexPresets(12).find(p => p.name === 'NDVI')!;
    expect(ndvi.expression).toBe('([band_8] - [band_4]) / ([band_8] + [band_4])');
  });
});
