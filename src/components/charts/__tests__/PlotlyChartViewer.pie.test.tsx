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

describe('CSV pie preview', () => {
  it('passes every saved pie option to the Plotly trace', () => {
    const config: ChartConfig = {
      chartType: 'pie',
      pie: {
        labels: 'category',
        values: 'amount',
        hole: 0.35,
        textinfo: 'label+percent',
        textposition: 'inside',
        sort: false,
        colors: ['#111111', '#222222'],
        marker: { line: { color: '#333333', width: 2 } },
      },
      sources: [{ type: 'externalURL', url: 'https://example.com/data.csv', format: 'csv' }],
    };

    render(<PlotlyChartViewer
      config={config}
      data={{ columns: ['category', 'amount'], data: [
        { category: 'Trees', amount: 20 },
        { category: 'Water', amount: 30 },
      ] }}
    />);

    const props = plot.mock.calls[0][0] as { data: Record<string, unknown>[] };
    expect(props.data[0]).toMatchObject({
      type: 'pie',
      labels: ['Trees', 'Water'],
      values: [20, 30],
      hole: 0.35,
      textinfo: 'label+percent',
      textposition: 'inside',
      sort: false,
      marker: {
        colors: ['#111111', '#222222'],
        line: { color: '#333333', width: 2 },
      },
    });
  });
});
