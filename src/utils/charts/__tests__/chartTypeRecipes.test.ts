import { describe, it, expect } from 'vitest';
import { convertChartType, getDisplayType, sourceForChartType } from '../chartTypeRecipes';
import type { ChartConfig } from '@/types/chart';

const lineConfig = {
  chartType: 'xy',
  x: 'date',
  traces: [{ y: 'a', type: 'scatter', mode: 'lines' }, { y: 'b', type: 'scatter', mode: 'lines' }],
} as unknown as ChartConfig;

describe('chart type cards', () => {
  it('choosing Pie selects the Field values source', () => {
    expect(sourceForChartType('pie', 'direct')).toBe('fieldValues');
  });

  it('choosing a line-style chart moves away from Field values but keeps other sources', () => {
    expect(sourceForChartType('line', 'fieldValues')).toBe('direct');
    expect(sourceForChartType('bar', 'pixelValues')).toBe('pixelValues');
  });

  it('switching between Line, Area and Bar keeps every series', () => {
    const area = convertChartType(lineConfig, 'area');
    expect(getDisplayType(area)).toBe('area');
    const bar = convertChartType(area, 'bar');
    expect(getDisplayType(bar)).toBe('bar');
    expect(bar.traces?.map(t => t.y)).toEqual(['a', 'b']);
  });
});
