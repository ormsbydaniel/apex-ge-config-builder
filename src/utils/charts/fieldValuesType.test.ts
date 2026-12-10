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
  it('moves hidden category labels when Field Values bars change orientation', () => {
    const vertical = {
      chartType: 'xy', x: 'field',
      traces: [{ y: 'value', type: 'bar', textposition: 'outside', texttemplate: '%{label}: %{value}' }],
      layout: { xaxis: { showticklabels: false, showgrid: true } },
    } as any;
    const horizontal = convertFieldValuesType(vertical, 'bar-horizontal');
    expect(horizontal.layout.yaxis.showticklabels).toBe(false);
    expect(horizontal.layout.xaxis).toEqual({ showgrid: true });
    const back = convertFieldValuesType(horizontal, 'bar');
    expect(back.layout.xaxis.showticklabels).toBe(false);
    expect(back.layout.yaxis).toBeUndefined();
  });
  it('carries custom colours to marker.color on bars and back', () => {
    const bar = convertFieldValuesType(pie, 'bar');
    expect(bar.traces[0].marker.color).toEqual(['#111111', '#222222']);
    expect(effectiveSliceColors(bar.traces[0], ['a', 'b'])).toEqual(['#111111', '#222222']);
    expect(convertFieldValuesType(bar, 'pie').traces[0].marker.colors).toEqual(['#111111', '#222222']);
  });
  it('saving drops the other type\'s settings but shares label positioning', () => {
    const converted = convertFieldValuesType(pie, 'bar');
    converted.traces[0].textposition = 'inside';
    converted.traces[0].texttemplate = '%{label}: %{value}';
    const bar = cleanFieldValuesTrace(converted.traces[0]);
    expect(bar.hole).toBeUndefined();
    expect(bar.textposition).toBe('inside');
    expect(bar.texttemplate).toBe('%{label}: %{value}');
    const back = cleanFieldValuesTrace({ ...bar, type: 'pie' });
    expect(back.orientation).toBeUndefined();
    expect(back.textposition).toBe('inside');
    expect(back.texttemplate).toBeUndefined();
  });
});
