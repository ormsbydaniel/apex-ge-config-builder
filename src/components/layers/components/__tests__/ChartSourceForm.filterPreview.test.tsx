import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChartSourceForm } from '../ChartSourceForm';
import { ChartConfigSchema } from '@/schemas/configSchema';
import type { ChartConfig } from '@/types/chart';

const { plot } = vi.hoisted(() => ({ plot: vi.fn() }));
vi.mock('react-plotly.js', () => ({ default: (props: unknown) => { plot(props); return null; } }));
vi.mock('@/contexts/ConfigContext', () => ({ useConfig: () => ({ dispatch: vi.fn() }) }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock('@/hooks/useChartEditorState', () => ({
  useChartEditorState: ({ initialConfig }: { initialConfig: ChartConfig }) => {
    const [config, setConfig] = React.useState(initialConfig);
    return { config, setConfig, parsedData: { columns: ['category', 'amount'], data: [
      { category: 'Trees', amount: 90 }, { category: 'Shrubs', amount: 5 }, { category: 'Grass', amount: 5 },
    ] }, numericColumns: ['amount'], selectedTraceIndex: 0, setSelectedTraceIndex: vi.fn(), isLoading: false };
  },
}));
vi.mock('../BandLabelEditorDialog', () => ({ BandLabelEditorDialog: () => null }));
beforeEach(() => {
  plot.mockClear();
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('CSV pie filter editor to preview and reopen', () => {
  it('shows real grouped values, saves the filter, validates it and reads the same preview after reopening', () => {
    const save = vi.fn();
    const props = { services: [], onAddChart: vi.fn(), onCancel: vi.fn(), editingIndex: 0, onUpdateChart: save };
    const view = render(<ChartSourceForm {...props} editingChart={{ chartType: 'pie', pie: { labels: 'category', values: 'amount' },
      sources: [{ type: 'externalURL', url: 'https://example.com/data.csv', format: 'csv' }] }} />);
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Options' }), { button: 0, ctrlKey: false });
    fireEvent.click(screen.getByRole('switch', { name: 'Filter small values' }));
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Small value threshold' }), { target: { value: '10' } });
    expect(plot.mock.lastCall?.[0].data[0]).toMatchObject({ labels: ['Trees', 'Other'], values: [90, 10], sort: false });
    fireEvent.click(screen.getByRole('button', { name: 'Update Chart' }));
    const chart = ChartConfigSchema.parse(JSON.parse(JSON.stringify(save.mock.calls[0][0]))) as ChartConfig;
    expect(chart.traces?.[0].filter).toEqual({ below: { percent: 10, groupAs: 'Other' } });
    view.unmount();
    render(<ChartSourceForm {...props} editingChart={chart} />);
    expect(plot.mock.lastCall?.[0].data[0]).toMatchObject({ labels: ['Trees', 'Other'], values: [90, 10] });
  });
});