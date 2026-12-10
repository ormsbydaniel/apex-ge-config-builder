import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlotlyChartViewer } from '../PlotlyChartViewer';
import type { ChartConfig } from '@/types/chart';

const { plot } = vi.hoisted(() => ({ plot: vi.fn() }));
vi.mock('react-plotly.js', () => ({ default: (props: unknown) => { plot(props); return null; } }));
beforeEach(() => plot.mockClear());
afterEach(cleanup);
const filter = { below: { percent: 10, groupAs: 'Other', color: '#bdbdbd' } };
const csv = { columns: ['category', 'value'], data: [
  { category: 'A', value: 90 }, { category: 'B', value: 5 }, { category: 'C', value: 5 },
] };

describe('filtered previews', () => {
  it('preserves the saved series hover template when grouping', () => {
    render(<PlotlyChartViewer data={csv} config={{ x: 'category', traces: [{ type: 'bar', y: 'value', filter, hovertemplate: 'Custom %{y}' }],
      sources: [{ type: 'externalURL' }] }} />);
    expect(plot.mock.calls[0][0].data[0].hovertemplate).toBe('Custom %{y}');
  });
  it('filters CSV pies from the trace while retaining pie presentation', () => {
    render(<PlotlyChartViewer data={csv} config={{ chartType: 'pie', pie: { labels: 'category', values: 'value', hole: 0.4 },
      traces: [{ type: 'pie', y: 'value', filter }], sources: [{ type: 'externalURL' }] }} />);
    expect(plot.mock.calls[0][0].data[0]).toMatchObject({ labels: ['A', 'Other'], values: [90, 10], hole: 0.4, sort: false });
  });
  it.each(['pie', 'bar'] as const)('filters inline %s using the actual feature values', type => {
    render(<PlotlyChartViewer data={{ columns: [], data: [] }} inlineValues={[90, 5, 5]} config={{
      chartType: type === 'pie' ? 'pie' : 'xy', traces: [{ type, y: 'value', filter }],
      sources: [{ type: 'inline', fields: ['A', 'B', 'C'] }],
    }} />);
    const trace = plot.mock.calls[0][0].data[0];
    expect(trace[type === 'pie' ? 'labels' : 'x']).toEqual(['A', 'Other']);
    expect(trace[type === 'pie' ? 'values' : 'y']).toEqual([90, 10]);
  });
  it('filters horizontal CSV bars and pins Other at the visual bottom', () => {
    render(<PlotlyChartViewer data={csv} config={{ x: 'category', traces: [{ type: 'bar', y: 'value', bar: { orientation: 'h' }, filter }],
      sources: [{ type: 'lookupURL', field: 'csv' }], layout: { yaxis: { categoryorder: 'total ascending' } } }} />);
    const { data, layout } = plot.mock.calls[0][0];
    expect(data[0]).toMatchObject({ y: ['A', 'Other'], x: [90, 10] });
    expect(layout.yaxis.categoryarray).toEqual(['Other', 'A']);
    expect(data[0]._filterBuckets).toBeUndefined();
  });
  it('filters each CSV series separately and aligns error bars', () => {
    render(<PlotlyChartViewer data={{ columns: ['category', 'value', 'error'], data: [
      { category: 'A', value: 90, error: 9 }, { category: 'B', value: 5, error: 0.5 },
    ] }} config={{ x: 'category', sources: [{ type: 'externalURL' }], traces: [
      { type: 'bar', y: 'value', filter: { below: { value: 10 } }, error_y: { array: 'error' } },
      { type: 'bar', y: 'value' },
    ] }} />);
    const traces = plot.mock.calls[0][0].data;
    expect(traces[0]).toMatchObject({ x: ['A'], y: [90], error_y: { array: [9] } });
    expect(traces[1].y).toEqual([90, 5]);
  });
  it('filters sampled band values without grouping bands', () => {
    const config: ChartConfig = { x: ['B1', 'B2', 'B3'], traces: [{ type: 'scatter', filter }], sources: [{ type: 'pixelValues' }] };
    render(<PlotlyChartViewer data={{ columns: [], data: [] }} config={config} sampleData={[90, 5, 5]} />);
    expect(plot.mock.calls[0][0].data[0]).toMatchObject({ x: ['B1'], y: [90] });
  });
  it('filters sampled dates after sampling without grouping dates', () => {
    const config: ChartConfig = { traces: [{ type: 'scatter', y: 'band_1', filter }], sources: [{ type: 'pixelTimeSeries' }] };
    render(<PlotlyChartViewer data={{ columns: [], data: [] }} config={config}
      sampleXLabels={['2026-01-01', '2026-02-01', '2026-03-01']} sampleSeries={[[90], [5], [5]]} />);
    expect(plot.mock.calls[0][0].data[0]).toMatchObject({ x: ['2026-01-01'], y: [90] });
  });
});