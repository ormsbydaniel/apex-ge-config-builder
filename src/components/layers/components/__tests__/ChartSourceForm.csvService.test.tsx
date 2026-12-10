import React from 'react';
import { fireEvent, render, screen, waitFor, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChartSourceForm } from '../ChartSourceForm';

const { dispatch, toast } = vi.hoisted(() => ({ dispatch: vi.fn(), toast: vi.fn() }));
vi.mock('@/contexts/ConfigContext', () => ({ useConfig: () => ({ dispatch }) }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast }) }));
vi.mock('@/hooks/useChartEditorState', () => ({
  useChartEditorState: ({ initialConfig }: { initialConfig: object }) => {
    const [config, setConfig] = React.useState(initialConfig);
    return { config, setConfig, parsedData: { columns: [], data: [] }, numericColumns: [], selectedTraceIndex: 0, setSelectedTraceIndex: vi.fn(), isLoading: false };
  },
}));
vi.mock('@/components/charts/PlotlyChartViewer', () => ({ PlotlyChartViewer: () => null }));
vi.mock('../BandLabelEditorDialog', () => ({ BandLabelEditorDialog: () => null }));
vi.mock('@/components/charts/FieldValuesFieldList', () => ({ FieldValuesFieldList: () => null }));
vi.mock('../ServiceCardList', () => ({
  ServiceCardList: ({ services, onServiceSelect }: any) => <button onClick={() => onServiceSelect(services[0])}>Test service</button>,
}));
vi.mock('../ServiceSelectionModals', () => ({
  ServiceSelectionModal: ({ onSelect, onClose }: any) => <div>
    <button onClick={() => onSelect('https://example.com/selected.csv')}>Select CSV</button>
    <button onClick={onClose}>Close browser</button>
  </div>,
}));

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function openEditor() {
  render(<ChartSourceForm
    services={[{ id: 'csv', name: 'CSV service', url: 'https://example.com', format: 'csv' } as any]}
    editingChart={{ chartType: 'xy', sources: [{ type: 'externalURL', url: '', format: 'csv' }], traces: [], layout: {} }}
    onAddChart={vi.fn()} onCancel={vi.fn()}
  />);
  fireEvent.mouseDown(screen.getByRole('tab', { name: 'Data Sources' }), { button: 0, ctrlKey: false });
}

describe('CSV pie options', () => {
  it('saves and reopens filtering without losing it when pie presentation changes', () => {
    const onUpdateChart = vi.fn();
    const props = { services: [], onAddChart: vi.fn(), onCancel: vi.fn(), editingIndex: 0, onUpdateChart };
    const view = render(<ChartSourceForm {...props} editingChart={{
      chartType: 'pie', pie: { labels: 'category', values: 'amount' },
      sources: [{ type: 'externalURL', url: 'https://example.com/data.csv', format: 'csv' }],
    }} />);
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Options' }), { button: 0, ctrlKey: false });
    fireEvent.click(screen.getByRole('switch', { name: 'Filter small values' }));
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Small value threshold' }), { target: { value: '3' } });
    fireEvent.click(screen.getByRole('switch', { name: 'Sort largest first' }));
    fireEvent.click(screen.getByRole('button', { name: 'Update Chart' }));
    const saved = onUpdateChart.mock.calls[0][0];
    expect(saved.traces).toEqual([{ type: 'pie', y: 'amount', filter: { below: { percent: 3, groupAs: 'Other' } } }]);
    expect(saved.pie.sort).toBe(false);
    view.unmount();
    render(<ChartSourceForm {...props} editingChart={saved} />);
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Options' }), { button: 0, ctrlKey: false });
    expect(screen.getByRole('spinbutton', { name: 'Small value threshold' })).toHaveValue(3);
    expect(screen.getByRole('switch', { name: 'Filter small values' })).toBeChecked();
  });

  it('saves options on the CSV pie settings and removes stray trace options', () => {
    const onAddChart = vi.fn();
    render(<ChartSourceForm
      services={[]}
      editingChart={{
        chartType: 'pie',
        pie: { labels: 'category', values: 'amount' },
        traces: [{ y: 'value', type: 'pie', textposition: 'outside' }],
        sources: [{ type: 'externalURL', url: 'https://example.com/data.csv', format: 'csv' }],
      }}
      onAddChart={onAddChart}
      onCancel={vi.fn()}
    />);

    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Options' }), { button: 0, ctrlKey: false });
    fireEvent.click(screen.getByRole('switch', { name: 'Sort largest first' }));
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Border width' }), { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add Chart' }));

    expect(onAddChart).toHaveBeenCalledOnce();
    const saved = onAddChart.mock.calls[0][0];
    expect(saved.pie).toMatchObject({
      labels: 'category',
      values: 'amount',
      sort: false,
      marker: { line: { width: 3 } },
    });
    expect(saved.traces).toBeUndefined();
  });
});

describe('CSV service browsing returns to Direct URL', () => {
  it('fills the selected URL and restores Direct URL focus', async () => {
    openEditor();
    fireEvent.click(screen.getByRole('button', { name: 'From Service' }));
    fireEvent.click(screen.getByRole('button', { name: 'Test service' }));
    fireEvent.click(screen.getByRole('button', { name: 'Select CSV' }));
    expect(screen.getByLabelText('CSV URL')).toHaveValue('https://example.com/selected.csv');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Direct URL' })).toHaveFocus());
    expect(screen.getByRole('button', { name: 'Direct URL' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('preserves the entered URL when the browser is dismissed', async () => {
    openEditor();
    fireEvent.change(screen.getByLabelText('CSV URL'), { target: { value: 'https://example.com/original.csv' } });
    fireEvent.click(screen.getByRole('button', { name: 'From Service' }));
    fireEvent.click(screen.getByRole('button', { name: 'Test service' }));
    fireEvent.click(screen.getByRole('button', { name: 'Close browser' }));
    expect(screen.getByLabelText('CSV URL')).toHaveValue('https://example.com/original.csv');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Direct URL' })).toHaveFocus());
  });

  it('preserves the URL and restores focus when the service picker is dismissed', async () => {
    openEditor();
    fireEvent.change(screen.getByLabelText('CSV URL'), { target: { value: 'https://example.com/original.csv' } });
    fireEvent.click(screen.getByRole('button', { name: 'From Service' }));
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByLabelText('CSV URL')).toHaveValue('https://example.com/original.csv');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Direct URL' })).toHaveFocus());
  });
});