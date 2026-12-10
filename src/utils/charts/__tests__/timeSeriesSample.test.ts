import { describe, it, expect } from 'vitest';
import { pickSampleIndices, runLimited, timeSeriesTraceValues } from '../timeSeriesSample';

describe('time-series preview sampling', () => {
  it('samples every date when there are at most 20', () => {
    expect(pickSampleIndices(5)).toEqual([0, 1, 2, 3, 4]);
  });
  it('caps long series at 20 evenly spaced dates including first and last', () => {
    const idx = pickSampleIndices(200);
    expect(idx).toHaveLength(20);
    expect(idx[0]).toBe(0);
    expect(idx[19]).toBe(199);
  });
  it('keeps order and turns failed reads into gaps', async () => {
    const r = await runLimited([async () => 1, async () => { throw new Error('x'); }, async () => 3], 2);
    expect(r).toEqual([1, null, 3]);
  });
  it('plots each band trace from its own band reference', () => {
    const samples = [[10, 20], null, [30, 40]];
    expect(timeSeriesTraceValues({ y: 'band_2' }, samples)).toEqual([20, null, 40]);
    expect(timeSeriesTraceValues({ y: '1' }, samples)).toEqual([10, null, 30]);
  });
  it('evaluates expression traces per date', () => {
    expect(timeSeriesTraceValues({ expression: '([band_2] - [band_1]) / ([band_2] + [band_1])' }, [[1, 3]])).toEqual([0.5]);
  });
});
