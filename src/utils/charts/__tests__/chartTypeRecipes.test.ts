import { describe, it, expect } from 'vitest';
import { convertChartType, getDisplayType, getSourceKind, stylesForSource, CSV_ORIGIN_RECIPES } from '../chartTypeRecipes';
import type { ChartConfig } from '@/types/chart';

const lineConfig = {
  chartType: 'xy',
  x: 'date',
  traces: [{ y: 'a', type: 'scatter', mode: 'lines' }, { y: 'b', type: 'scatter', mode: 'lines' }],
} as unknown as ChartConfig;

const ids = (k: Parameters<typeof stylesForSource>[0]) => stylesForSource(k).filter(s => s.available).map(s => s.id);

describe('chart data source cards', () => {
  it('CSV, pixel values and time series offer line, area and bar styles', () => {
    expect(ids('direct')).toEqual(['line', 'area', 'bar']);
    expect(ids('service')).toEqual(['line', 'area', 'bar']);
    expect(ids('pixelValues')).toEqual(['line', 'area', 'bar']);
    expect(ids('pixelTimeSeries')).toEqual(['line', 'area', 'bar']);
  });

  it('field values offer only pie', () => {
    expect(ids('fieldValues')).toEqual(['pie']);
  });

  it('CSV algorithm output is not yet available', () => {
    expect(CSV_ORIGIN_RECIPES.find(o => o.id === 'algorithmOutput')?.available).toBe(false);
  });

  it('editing a saved chart opens on its data source', () => {
    expect(getSourceKind({ sources: [{ type: 'pixelValues' }] } as unknown as ChartConfig)).toBe('pixelValues');
    expect(getSourceKind({ sources: [{ type: 'inline' }] } as unknown as ChartConfig)).toBe('fieldValues');
    expect(getSourceKind(lineConfig)).toBe('direct');
  });

  it('switching between Line, Area and Bar keeps every series', () => {
    const area = convertChartType(lineConfig, 'area');
    expect(getDisplayType(area)).toBe('area');
    const bar = convertChartType(area, 'bar');
    expect(getDisplayType(bar)).toBe('bar');
    expect(bar.traces?.map(t => t.y)).toEqual(['a', 'b']);
  });
});
