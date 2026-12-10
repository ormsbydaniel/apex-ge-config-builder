import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChartSourceForm } from '../ChartSourceForm';
import type { ChartConfig } from '@/types/chart';

const { dispatch, toast } = vi.hoisted(() => ({ dispatch: vi.fn(), toast: vi.fn() }));
vi.mock('@/contexts/ConfigContext', () => ({ useConfig: () => ({ dispatch }) }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast }) }));
vi.mock('@/hooks/useChartEditorState', () => ({
  useChartEditorState: ({ initialConfig }: { initialConfig: ChartConfig }) => {
    const [config, setConfig] = React.useState(initialConfig);
    return {
      config,
      setConfig,
      parsedData: { columns: [], data: [] },
      numericColumns: [],
      selectedTraceIndex: 0,
      setSelectedTraceIndex: vi.fn(),
      isLoading: false,
    };
  },
}));
vi.mock('@/components/charts/PlotlyChartViewer', () => ({ PlotlyChartViewer: () => null }));
vi.mock('../BandLabelEditorDialog', () => ({ BandLabelEditorDialog: () => null }));
vi.mock('@/components/charts/FieldValuesFieldList', () => ({
  FieldValuesFieldList: ({ selected, onChange }: { selected: string[]; onChange: (fields: string[]) => void }) => (
    <button type="button" onClick={() => onChange(selected.slice(1))}>Remove first test field</button>
  ),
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

describe('Field Values chart saving', () => {
  it.each([
    { chartType: 'pie' as const, traces: [{ y: 'value', type: 'pie' as const }] },
    { traces: [{ y: 'value', type: 'pie' as const }] },
  ])('edits and saves pie options for trace-based pie configuration %j', (pieConfig) => {
    const onUpdateChart = vi.fn();
    render(<ChartSourceForm
      services={[]}
      editingChart={{
        ...pieConfig,
        x: 'field',
        sources: [{ type: 'inline', fields: ['Tree cover'] }],
      }}
      editingIndex={0}
      onUpdateChart={onUpdateChart}
      onAddChart={vi.fn()}
      onCancel={vi.fn()}
    />);

    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Options' }), { button: 0, ctrlKey: false });
    fireEvent.click(screen.getByRole('switch', { name: 'Sort largest first' }));
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Border width' }), { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update Chart' }));

    const saved = onUpdateChart.mock.calls[0][0] as ChartConfig;
    expect(saved.traces?.[0]).toMatchObject({ type: 'pie', y: 'value', sort: false, marker: { line: { width: 3 } } });
  });

  it('removes a selected field without dropping the required pie trace value reference', () => {
    const onUpdateChart = vi.fn();
    const editingChart: ChartConfig = {
      chartType: 'pie',
      title: 'Land Cover Categories',
      x: 'field',
      traces: [{ y: 'value', type: 'pie' }],
      layout: { height: 400, showlegend: true },
      sources: [{ type: 'inline', fields: ['Tree cover', 'Shrubland'] }],
    };

    render(<ChartSourceForm
      services={[]}
      editingChart={editingChart}
      editingIndex={0}
      onUpdateChart={onUpdateChart}
      onAddChart={vi.fn()}
      onCancel={vi.fn()}
    />);

    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Data Sources' }), { button: 0, ctrlKey: false });
    fireEvent.click(screen.getByRole('button', { name: 'Remove first test field' }));
    fireEvent.click(screen.getByRole('button', { name: 'Update Chart' }));

    expect(onUpdateChart).toHaveBeenCalledOnce();
    const saved = onUpdateChart.mock.calls[0][0] as ChartConfig;
    expect(saved.x).toBe('field');
    expect(saved.traces).toEqual([{ y: 'value', type: 'pie' }]);
    expect(saved.sources).toEqual([{ type: 'inline', fields: ['Shrubland'] }]);
    expect(saved.layout).toEqual(editingChart.layout);
  });

  it('restores the required value reference when re-saving a chart affected by the old editor', () => {
    const onUpdateChart = vi.fn();
    render(<ChartSourceForm
      services={[]}
      editingChart={{
        chartType: 'pie',
        title: 'Land Cover Categories',
        x: 'field',
        traces: [{ type: 'pie' }],
        sources: [{ type: 'inline', fields: ['Tree cover'] }],
      }}
      editingIndex={0}
      onUpdateChart={onUpdateChart}
      onAddChart={vi.fn()}
      onCancel={vi.fn()}
    />);

    fireEvent.click(screen.getByRole('button', { name: 'Update Chart' }));

    const saved = onUpdateChart.mock.calls[0][0] as ChartConfig;
    expect(saved.traces).toEqual([{ type: 'pie', y: 'value' }]);
  });

  it('saves a manual category-axis label override', () => {
    const onUpdateChart = vi.fn();
    render(<ChartSourceForm
      services={[]}
      editingChart={{
        chartType: 'xy',
        x: 'field',
        traces: [{ y: 'value', type: 'bar', textposition: 'outside', texttemplate: '%{label}: %{value}' }],
        layout: { xaxis: { showticklabels: false, showgrid: true } },
        sources: [{ type: 'inline', fields: ['Tree cover'] }],
      }}
      editingIndex={0}
      onUpdateChart={onUpdateChart}
      onAddChart={vi.fn()}
      onCancel={vi.fn()}
    />);

    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Options' }), { button: 0, ctrlKey: false });
    fireEvent.click(screen.getByRole('switch', { name: 'Show category axis labels' }));
    fireEvent.click(screen.getByRole('button', { name: 'Update Chart' }));

    const saved = onUpdateChart.mock.calls[0][0] as ChartConfig;
    expect(saved.layout?.xaxis).toEqual({ showgrid: true });
  });

  it('saves bar data labels chosen in the Axes tab', () => {
    const onUpdateChart = vi.fn();
    render(<ChartSourceForm
      services={[]}
      editingChart={{
        chartType: 'xy',
        x: 'field',
        traces: [{ y: 'value', type: 'bar' }],
        sources: [{ type: 'inline', fields: ['Tree cover'] }],
      }}
      editingIndex={0}
      onUpdateChart={onUpdateChart}
      onAddChart={vi.fn()}
      onCancel={vi.fn()}
    />);

    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Options' }), { button: 0, ctrlKey: false });
    fireEvent.click(screen.getByRole('switch', { name: 'Show data labels' }));
    fireEvent.click(screen.getByRole('button', { name: 'Update Chart' }));

    const saved = onUpdateChart.mock.calls[0][0] as ChartConfig;
    expect(saved.traces?.[0]).toMatchObject({
      type: 'bar',
      y: 'value',
      textposition: 'outside',
      texttemplate: '%{value}',
    });
  });
});
