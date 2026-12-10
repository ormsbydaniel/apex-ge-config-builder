import { describe, expect, it } from 'vitest';
import { applyBarLayout, buildSeriesTrace } from '../plotlySeries';
import { ChartTrace } from '@/types/chart';

const barTrace: ChartTrace = {
  y: 'value',
  name: 'Maximum',
  type: 'bar',
  marker: {
    color: '#22c55e',
    opacity: 0.55,
    line: { color: '#14532d', width: 2 },
  },
  bar: { orientation: 'v' },
};

describe('shared bar series rendering', () => {
  it.each(['CSV', 'Pixel values', 'Pixel time series'])('%s keeps colour, opacity, and border settings', () => {
    const result = buildSeriesTrace(barTrace, 0, ['A', 'B'], [10, 20]);
    expect(result.marker).toEqual({
      size: undefined,
      color: '#22c55e',
      symbol: undefined,
      opacity: 0.55,
      line: { color: '#14532d', width: 2 },
    });
  });

  it('swaps category and value data for horizontal bars', () => {
    const result = buildSeriesTrace({
      ...barTrace,
      bar: { orientation: 'h' },
    }, 0, ['A', 'B'], [10, 20]);

    expect(result.orientation).toBe('h');
    expect(result.x).toEqual([10, 20]);
    expect(result.y).toEqual(['A', 'B']);
  });

  it('passes native data-label settings through without changing them for horizontal bars', () => {
    const labelled = { ...barTrace, textposition: 'outside' as const, texttemplate: '%{label}: %{value}' };
    expect(buildSeriesTrace(labelled, 0, ['A'], [10])).toMatchObject({
      textposition: 'outside',
      texttemplate: '%{label}: %{value}',
    });
    expect(buildSeriesTrace({ ...labelled, bar: { orientation: 'h' } }, 0, ['A'], [10])).toMatchObject({
      orientation: 'h',
      textposition: 'outside',
      texttemplate: '%{label}: %{value}',
    });
  });

  it('passes grouped/stacked layout and both spacing values to Plotly', () => {
    const layout: Record<string, unknown> = {};
    applyBarLayout(layout, { barmode: 'stack', bargap: 0.25, bargroupgap: 0.1 });
    expect(layout).toEqual({ barmode: 'stack', bargap: 0.25, bargroupgap: 0.1 });
  });
});
