import { describe, it, expect } from 'vitest';
import { samplingDraftFrom, samplingOptionsFromDraft } from '../timeSeriesSampling';

describe('time-series sampling options', () => {
  it('does not save empty fields', () => {
    expect(samplingOptionsFromDraft(samplingDraftFrom(undefined))).toEqual({});
  });
  it('saves typed values as numbers, keeping zero as a valid nodata', () => {
    const draft = { ...samplingDraftFrom(undefined), nodata: '0', projection: ' EPSG:32633 ', maxSamples: '60', maxUnknownReads: '10', maxSampleBytes: '8388608' };
    expect(samplingOptionsFromDraft(draft)).toEqual({ nodata: 0, projection: 'EPSG:32633', maxSamples: 60, maxUnknownReads: 10, maxSampleBytes: 8388608 });
  });
  it('drops non-positive or fractional limits', () => {
    const draft = { ...samplingDraftFrom(undefined), maxSamples: '0', maxUnknownReads: '2.5', maxSampleBytes: 'abc', nodata: '-9999' };
    expect(samplingOptionsFromDraft(draft)).toEqual({ nodata: -9999 });
  });
  it('reopens saved values', () => {
    expect(samplingDraftFrom({ maxSamples: 60, nodata: -1 })).toMatchObject({ maxSamples: '60', nodata: '-1', projection: '' });
  });
});
