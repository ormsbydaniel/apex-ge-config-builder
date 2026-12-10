import { describe, it, expect } from 'vitest';
import { convertFieldValuesType, cleanFieldValuesTrace, fieldValuesChartType, effectiveSliceColors } from './pieStyle';

const pie = { chartType: 'pie', x: 'field', traces: [{ y: 'value', type: 'pie', hole: 0.4, marker: { colors: ['#111111', '#222222'] } }] } as any;

describe('Field Values chart types', () => {
  it('horizontal bar saves orientation h and keeps y/x', () => {
    const c = convertFieldValuesType(pie, 'bar-horizontal');
    expect(fieldValuesChartType(c)).toBe('bar-horizontal');
    expect(c.x).toBe('field');
    expect(cleanFieldValuesTrace(c.traces[0])).toMatchObject({ type: 'bar', orientation: 'h', y: 'value' });
  });
  it('carries custom colours to marker.color on bars and back', () => {
    const bar = convertFieldValuesType(pie, 'bar');
    expect(bar.traces[0].marker.color).toEqual(['#111111', '#222222']);
    expect(effectiveSliceColors(bar.traces[0], ['a', 'b'])).toEqual(['#111111', '#222222']);
    expect(convertFieldValuesType(bar, 'pie').traces[0].marker.colors).toEqual(['#111111', '#222222']);
  });
  it('saving drops the other type\'s settings', () => {
    const bar = cleanFieldValuesTrace(convertFieldValuesType(pie, 'bar').traces[0]);
    expect(bar.hole).toBeUndefined();
    const back = cleanFieldValuesTrace({ ...convertFieldValuesType(pie, 'bar-horizontal').traces[0], type: 'pie' });
    expect(back.orientation).toBeUndefined();
  });
});
