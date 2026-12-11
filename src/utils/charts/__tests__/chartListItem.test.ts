import { describe, it, expect } from 'vitest';
import { moveChartInList, chartTypeLabel } from '../chartListItem';

describe('moveChartInList', () => {
  it('moves a chart up, down, to top and to bottom', () => {
    expect(moveChartInList(['a', 'b', 'c'], 1, 0)).toEqual(['b', 'a', 'c']);
    expect(moveChartInList(['a', 'b', 'c'], 1, 2)).toEqual(['a', 'c', 'b']);
    expect(moveChartInList(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
    expect(moveChartInList(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
  });
  it('ignores moves past either end', () => {
    const list = ['a', 'b'];
    expect(moveChartInList(list, 0, -1)).toBe(list);
    expect(moveChartInList(list, 1, 2)).toBe(list);
  });
});

describe('chartTypeLabel', () => {
  it('names chart types as the chart picker does', () => {
    expect(chartTypeLabel({ traces: [{ type: 'scatter' }] } as any)).toBe('Line');
    expect(chartTypeLabel({ traces: [{ type: 'scatter', fill: 'tozeroy' }] } as any)).toBe('Area');
    expect(chartTypeLabel({ traces: [{ type: 'bar' }] } as any)).toBe('Bar (vertical)');
    expect(chartTypeLabel({ traces: [{ type: 'bar', orientation: 'h' }] } as any)).toBe('Bar (horizontal)');
    expect(chartTypeLabel({ traces: [{ type: 'bar', bar: { orientation: 'h' } }] } as any)).toBe('Bar (horizontal)');
    expect(chartTypeLabel({ chartType: 'pie' } as any)).toBe('Pie');
  });
});
