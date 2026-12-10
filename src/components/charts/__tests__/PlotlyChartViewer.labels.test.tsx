import React from 'react';
import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PlotlyChartViewer } from '../PlotlyChartViewer';
import type { ChartConfig } from '@/types/chart';

const { plot } = vi.hoisted(() => ({ plot: vi.fn() }));
vi.mock('react-plotly.js', () => ({
  default: (props: unknown) => {
    plot(props);
    return null;
  },
}));

beforeEach(() => plot.mockClear());

describe('bar label preview', () => {
  it('passes Field Values label settings to the inline bar trace', () => {
    const config: ChartConfig = {
      chartType: 'xy',
      x: 'field',
      traces: [{ y: 'value', type: 'bar', textposition: 'inside', texttemplate: '%{value}' }],
      layout: { xaxis: { showticklabels: false } },
      sources: [{ type: 'inline', fields: ['Trees', 'Water'] }],
    };
    render(<PlotlyChartViewer config={config} data={{ columns: [], data: [] }} inlineValues={[20, 30]} />);

    const props = plot.mock.calls[0][0] as { data: Record<string, unknown>[]; layout: Record<string, any> };
    expect(props.data[0]).toMatchObject({
      type: 'bar',
      textposition: 'inside',
      texttemplate: '%{value}',
    });
    expect(props.layout.xaxis.showticklabels).toBe(false);
  });

  it('passes CSV label settings to the shared bar trace builder', () => {
    const config: ChartConfig = {
      chartType: 'xy',
      x: 'category',
      traces: [{ y: 'value', type: 'bar', bar: { orientation: 'h' }, textposition: 'outside', texttemplate: '%{label}' }],
      layout: { yaxis: { showticklabels: false } },
      sources: [{ type: 'externalURL', url: 'https://example.com/data.csv', format: 'csv' }],
    };
    render(<PlotlyChartViewer
      config={config}
      data={{ columns: ['category', 'value'], data: [{ category: 'Trees', value: 20 }] }}
    />);

    const props = plot.mock.calls[0][0] as { data: Record<string, unknown>[]; layout: Record<string, any> };
    expect(props.data[0]).toMatchObject({
      type: 'bar',
      textposition: 'outside',
      texttemplate: '%{label}',
      orientation: 'h',
    });
    expect(props.layout.yaxis.showticklabels).toBe(false);
  });
});
