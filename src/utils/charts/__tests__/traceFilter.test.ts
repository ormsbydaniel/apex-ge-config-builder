import { describe, expect, it } from 'vitest';
import { applyTraceFilter, filterTraceItems, pinFilterBuckets, setChartTraceFilter } from '../traceFilter';

const labels = ['A', 'B', 'C', 'D', 'E'];
describe('trace value filtering', () => {
  it('leaves non-pie traces unchanged without a filter', () => {
    const trace = { type: 'bar', x: labels, y: [0, -1, NaN, 2, 4] };
    expect(applyTraceFilter(trace)).toBe(trace);
  });
  it('always removes invalid and non-positive pie slices', () => {
    const result = applyTraceFilter({ type: 'pie', labels: ['A', 'zero', 'negative', 'nan', 'infinite', 'null'], values: [4, 0, -1, NaN, Infinity, null] });
    expect(result.labels).toEqual(['A']);
    expect(result.values).toEqual([4]);
  });
  it.each([0, [0, -9999]])('excludes single or multiple exact values: %j', values => {
    const result = filterTraceItems(['A', 'B', 'C'], [0, -9999, 5], { exclude: { values } });
    expect(result.items.map(item => item.value)).toEqual(Array.isArray(values) ? [5] : [-9999, 5]);
  });
  it('drops non-finite values when a non-pie filter is present', () => {
    expect(filterTraceItems(labels, [0, -2, Infinity, NaN, 4], {}).items.map(item => item.value)).toEqual([0, -2, 4]);
  });
  it('calculates percentages after exclusion, with a strict threshold', () => {
    const result = filterTraceItems(['nodata', 'A', 'B', 'C'], [-9999, 96, 2, 2], {
      exclude: { values: -9999 }, below: { percent: 2 },
    });
    expect(result.total).toBe(100);
    expect(result.items.map(item => item.label)).toEqual(['A', 'B', 'C']);
  });
  it('groups below first, with final buckets excluded from maximum-item ranking', () => {
    const result = filterTraceItems(labels, [70, 20, 5, 3, 2], {
      below: { value: 4, groupAs: 'Minor', color: 'red' },
      maxItems: { count: 1, groupAs: 'Other', color: 'blue' },
    });
    expect(result.items.map(item => item.label)).toEqual(['A']);
    expect(result.buckets.map(item => [item.label, item.value, item.color])).toEqual([['Minor', 5, 'red'], ['Other', 25, 'blue']]);
  });
  it('does not rename a single match, but drop-only rules still remove it', () => {
    expect(filterTraceItems(['A', 'B'], [99, 1], { below: { percent: 2, groupAs: 'Other' } }).items).toHaveLength(2);
    expect(filterTraceItems(['A', 'B'], [99, 1], { below: { percent: 2 } }).items.map(item => item.label)).toEqual(['A']);
  });
  it('keeps maxItems ties in data order without sorting the surviving data', () => {
    expect(filterTraceItems(labels, [4, 8, 8, 1, 2], { maxItems: { count: 2 } }).items.map(item => item.label)).toEqual(['B', 'C']);
  });
  it('does not apply percentage rules to zero or negative totals', () => {
    expect(filterTraceItems(['A', 'B'], [-2, 2], { below: { percent: 10 } }).items).toHaveLength(2);
  });
  it.each(['pixelValues', 'pixelTimeSeries'])('only drops for %s even with imported grouping options', () => {
    const result = filterTraceItems(labels, [95, 2, 1, 1, 1], {
      below: { percent: 2, groupAs: 'Other' }, maxItems: { count: 1, groupAs: 'Overflow' },
    }, { pixel: true });
    expect(result.items.map(item => item.label)).toEqual(['A']);
    expect(result.buckets).toEqual([]);
  });
  it('keeps colours, labels, customdata and error arrays aligned when dropping', () => {
    const result = applyTraceFilter({ type: 'bar', x: ['A', 'B', 'C'], y: [1, 5, 2],
      text: ['first', 'second', 'third'], customdata: [10, 20, 30],
      marker: { color: ['red', 'green', 'blue'] }, error_y: { array: [0.1, 0.5, 0.2] } }, { below: { value: 2 } });
    expect(result).toMatchObject({ x: ['B', 'C'], y: [5, 2], text: ['second', 'third'], customdata: [20, 30],
      marker: { color: ['green', 'blue'] }, error_y: { array: [0.5, 0.2] } });
  });
  it('pins pie buckets last while sorting surviving slices and preserving colours', () => {
    const result = applyTraceFilter({ type: 'pie', labels: ['A', 'B', 'C', 'D'], values: [3, 5, 1, 1],
      marker: { colors: ['red', 'green', 'blue', 'yellow'] } }, { below: { value: 2, groupAs: 'Other', color: 'gray' } });
    expect(result.labels).toEqual(['B', 'A', 'Other']);
    expect(result.values).toEqual([5, 3, 2]);
    expect(result.marker.colors).toEqual(['green', 'red', 'gray']);
    expect(result.sort).toBe(false);
  });
  it('uses category colour only if no explicit bucket colour is set', () => {
    const categories = [{ label: 'Other', value: 0, color: 'pink' }];
    const options = { categories };
    expect(filterTraceItems(labels, [96, 1, 1, 1, 1], { below: { percent: 2, groupAs: 'Other' } }, options).buckets[0].color).toBe('pink');
    expect(filterTraceItems(labels, [96, 1, 1, 1, 1], { below: { percent: 2, groupAs: 'Other', color: 'red' } }, options).buckets[0].color).toBe('red');
  });
  it('formats small shares, escapes member labels and uses horizontal hover coordinates', () => {
    const result = applyTraceFilter({ type: 'bar', orientation: 'h', y: ['Big', '<small>', 'Tiny'], x: [999.8, 0.1, 0.1] },
      { below: { percent: 2, groupAs: 'Other' } });
    expect(result.customdata[1]).toBe('&lt;small&gt; &lt; 0.1%<br>Tiny &lt; 0.1%');
    expect(result.hovertemplate[1]).toContain('%{y}: %{x}');
  });
  it('preserves an explicit hover template', () => {
    const result = applyTraceFilter({ type: 'pie', labels: ['A', 'B', 'C'], values: [98, 1, 1], hovertemplate: 'My template' },
      { below: { percent: 2, groupAs: 'Other' } });
    expect(result.hovertemplate).toBe('My template');
  });
  it('keeps a single-series bar colour when adding a coloured bucket', () => {
    const result = applyTraceFilter({ type: 'bar', x: ['A', 'B', 'C', 'D'], y: [60, 38, 1, 1], line: { color: 'blue' } },
      { below: { value: 2, groupAs: 'Other', color: 'gray' } });
    expect(result.marker.color).toEqual(['blue', 'blue', 'gray']);
  });
  it.each([false, true])('pins bar buckets at the visual end with horizontal=%s', horizontal => {
    const trace = applyTraceFilter({ type: 'bar', ...(horizontal ? { orientation: 'h', y: ['A', 'B', 'C', 'D'], x: [40, 30, 20, 10] }
      : { x: ['A', 'B', 'C', 'D'], y: [40, 30, 20, 10] }) }, { below: { value: 31, groupAs: 'Other' } });
    const layout: Record<string, any> = horizontal ? { yaxis: { categoryorder: 'total ascending' } } : { xaxis: { categoryorder: 'total descending' } };
    pinFilterBuckets([trace], layout);
    expect(layout[horizontal ? 'yaxis' : 'xaxis'].categoryarray).toEqual(horizontal ? ['Other', 'A'] : ['A', 'Other']);
    expect(trace._filterBuckets).toBeUndefined();
  });
  it('saves CSV pie filters on a trace, never in pie presentation', () => {
    const result = setChartTraceFilter({ pie: { labels: 'category', values: 'amount', hole: 0.4 } }, 0, { below: { percent: 2 } });
    expect(result.traces).toEqual([{ type: 'pie', y: 'amount', filter: { below: { percent: 2 } } }]);
    expect(result.x).toBe('category');
    expect(result.pie).toEqual({ labels: 'category', values: 'amount', hole: 0.4 });
  });
});