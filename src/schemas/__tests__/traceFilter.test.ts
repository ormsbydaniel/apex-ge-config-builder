import { describe, expect, it } from 'vitest';
import { ChartConfigSchema, ChartTraceFilterSchema } from '../configSchema';

describe('chart trace filter schema', () => {
  it('preserves all rules through validation and a JSON round trip', () => {
    const config = { chartType: 'pie', pie: { labels: 'category', values: 'amount' }, traces: [{ type: 'pie', y: 'amount', filter: {
      exclude: { values: [0, -9999] }, below: { percent: 2, groupAs: 'Minor', color: '#d9d9d9' }, maxItems: { count: 8, groupAs: 'Other' },
    } }] };
    expect(ChartConfigSchema.parse(JSON.parse(JSON.stringify(config)))).toEqual(config);
  });
  it.each([{ below: {} }, { below: { value: 1, percent: 2 } }, { below: { percent: -1 } }, { below: { percent: 101 } },
    { maxItems: { count: 0 } }, { maxItems: { count: 1.5 } }, { below: { value: Infinity } },
    { exclude: { values: [NaN] } }, { exclude: { values: 0, groupAs: 'Other' } },
    { below: { value: 2, groupAs: ' ' } }, { unknown: {} }])('rejects invalid rules %j', rule => {
    expect(ChartTraceFilterSchema.safeParse(rule).success).toBe(false);
  });
  it('accepts the boundary percentages and finite negative value thresholds', () => {
    expect(ChartTraceFilterSchema.safeParse({ below: { percent: 0 } }).success).toBe(true);
    expect(ChartTraceFilterSchema.safeParse({ below: { percent: 100 } }).success).toBe(true);
    expect(ChartTraceFilterSchema.safeParse({ below: { value: -5 } }).success).toBe(true);
  });
  it('preserves per-item bar colours', () => {
    expect(ChartConfigSchema.parse({ traces: [{ type: 'bar', marker: { color: ['red', 'blue'] } }] }).traces?.[0].marker?.color).toEqual(['red', 'blue']);
  });
});