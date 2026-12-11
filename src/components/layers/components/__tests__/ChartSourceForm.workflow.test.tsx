import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChartSourceForm } from '../ChartSourceForm';
import type { ChartConfig } from '@/types/chart';
import definition from '@/utils/charts/__tests__/fixtures/timeseries_statistics.json';

const { preview, dispatch } = vi.hoisted(() => ({ preview: vi.fn(), dispatch: vi.fn() }));
vi.mock('@/contexts/ConfigContext', () => ({ useConfig: () => ({ dispatch }) }));
const auth = vi.hoisted(() => ({ authenticated: false }));
vi.mock('@/auth/AuthContext', () => ({ useAuth: () => ({ ready: true, authenticated: auth.authenticated, login: vi.fn(), getToken: async () => 'token', env: { APEX_DISPATCHER_API_BASE_URL: 'dispatch.test' } }) }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock('@/components/charts/PlotlyChartViewer', () => ({ PlotlyChartViewer: (props: unknown) => { preview(props); return null; } }));
vi.mock('../BandLabelEditorDialog', () => ({ BandLabelEditorDialog: () => null }));

beforeEach(() => {
  preview.mockClear();
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => definition })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); auth.authenticated = false; });
const tab = (name: string) => fireEvent.mouseDown(screen.getByRole('tab', { name }), { button: 0, ctrlKey: false });
const context = { serviceId: 'timeseries_statistics', serviceProvider: 'vito' };

describe('workflow chart editor', () => {
  it('uses real CSV columns, keeps samples across tabs, saves without sample data and reopens settings', async () => {
    const add = vi.fn();
    const props = { services: [], workflowContext: context, onAddChart: add, onCancel: vi.fn() };
    const view = render(<ChartSourceForm {...props} />);
    await waitFor(() => expect(screen.getByRole('switch', { name: 'Plot B04_mean' })).toBeInTheDocument());
    expect(screen.getByRole('switch', { name: 'Plot B04_mean' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Plot B08_sd' })).toBeChecked();
    expect(preview.mock.lastCall?.[0].config.traces).toHaveLength(14);
    fireEvent.click(screen.getByRole('button', { name: 'Use real CSV sample instead' }));
    fireEvent.click(screen.getByRole('button', { name: 'Paste' }));
    fireEvent.change(screen.getByLabelText('CSV text'), { target: { value: 'date,temperature,humidity\n2026-01-01,12,70\n2026-01-02,14,65' } });
    fireEvent.click(screen.getByRole('button', { name: 'Use CSV text' }));
    await waitFor(() => expect(screen.getByRole('switch', { name: 'Plot temperature' })).toBeInTheDocument());
    expect(screen.getByRole('switch', { name: 'Plot temperature' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Plot humidity' })).toBeChecked();
    tab('Chart Title');
    fireEvent.change(screen.getByLabelText('Main Title (optional)'), { target: { value: 'Weather' } });
    tab('Data Sources');
    expect(screen.getByRole('switch', { name: 'Plot temperature' })).toBeChecked();
    expect(preview.mock.lastCall?.[0].data.data[0]).toEqual({ date: '2026-01-01', temperature: 12, humidity: 70 });
    fireEvent.click(screen.getByRole('button', { name: 'Add Chart' }));
    const saved: ChartConfig = add.mock.calls[0][0];
    expect(saved.title).toBe('Weather');
    expect(saved.sources).toEqual([{ type: 'externalURL', format: 'csv', label: undefined, sortRows: undefined }]);
    expect(saved.traces?.[0].y).toBe('temperature');
    expect(JSON.stringify(saved)).not.toContain('2026-01-01');
    view.unmount();
    const update = vi.fn();
    render(<ChartSourceForm {...props} editingChart={saved} editingIndex={0} onUpdateChart={update} />);
    expect(screen.getByLabelText('Main Title (optional)')).toHaveValue('Weather');
    fireEvent.click(screen.getByRole('button', { name: 'Update Chart' }));
    expect(update.mock.calls[0][0].traces).toEqual(saved.traces);
  });

  it('retains additional sources when updating a workflow chart', () => {
    const update = vi.fn();
    render(<ChartSourceForm services={[]} workflowContext={context} editingIndex={0} onUpdateChart={update} onAddChart={vi.fn()} onCancel={vi.fn()} editingChart={{
      x: 'category', traces: [{ y: 'amount', type: 'bar' }], sources: [{ type: 'externalURL', url: 'https://expired', label: 'Result' }, { type: 'externalURL', url: 'https://extra' }],
    }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Update Chart' }));
    expect(update.mock.calls[0][0].sources).toEqual([{ type: 'externalURL', format: 'csv', label: 'Result', sortRows: undefined }, { type: 'externalURL', url: 'https://extra' }]);
    expect(update.mock.calls[0][0].x).toBe('category');
  });

  it('keeps All off across tab switches rather than applying defaults again', async () => {
    render(<ChartSourceForm services={[]} workflowContext={context} onAddChart={vi.fn()} onCancel={vi.fn()} />);
    await waitFor(() => expect(screen.getByRole('switch', { name: 'Plot B04_mean' })).toBeChecked());
    fireEvent.click(screen.getByRole('button', { name: 'All off' }));
    expect(preview.mock.lastCall?.[0].config.traces).toEqual([]);
    tab('Styling');
    tab('Data Sources');
    expect(screen.getByRole('switch', { name: 'Plot B04_mean' })).not.toBeChecked();
    fireEvent.click(screen.getByRole('button', { name: 'All on' }));
    expect(preview.mock.lastCall?.[0].config.traces).toHaveLength(14);
  });

  it('does not turn on unselected columns in an existing chart when its sample loads', async () => {
    const chart: ChartConfig = { x: 'date', traces: [{ y: 'B04_mean', name: 'Red mean', type: 'scatter' }], sources: [{ type: 'externalURL' }] };
    render(<ChartSourceForm services={[]} workflowContext={context} editingChart={chart} onAddChart={vi.fn()} onCancel={vi.fn()} />);
    tab('Data Sources');
    await waitFor(() => expect(screen.getByRole('switch', { name: 'Plot B04_mean' })).toBeChecked());
    expect(screen.getByRole('switch', { name: 'Plot B08_mean' })).not.toBeChecked();
    expect(preview.mock.lastCall?.[0].config.traces).toEqual(chart.traces);
  });

  it('loads the first CSV result of a previous run as the sample and never saves the run or its link', async () => {
    auth.authenticated = true;
    const app = 'https://raw.githubusercontent.com/x/timeseries_statistics.json';
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (url.endsWith('/jobs_status')) return { ok: true, text: async () => JSON.stringify({ processing_jobs: [
        { id: 5, title: 'Ghent run', status: 'finished', service: { application: app } },
        { id: 6, title: 'Other run', status: 'finished', service: { application: 'https://y/other.json' } },
      ] }) };
      if (url.endsWith('/unit_jobs/5/results')) return { ok: true, text: async () => JSON.stringify({ assets: {
        map: { href: 'https://r/out.tif', type: 'image/tiff' },
        stats: { href: 'https://r/stats.csv?sig=1', type: 'text/csv' },
      } }) };
      if (url === 'https://r/stats.csv?sig=1') return { ok: true, text: async () => 'date,ndvi\n2026-01-01,0.4\n2026-02-01,0.5' };
      return { ok: true, json: async () => definition };
    }));
    const add = vi.fn();
    render(<ChartSourceForm services={[]} workflowContext={context} onAddChart={add} onCancel={vi.fn()} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Use real CSV sample instead' }));
    expect(await screen.findByRole('button', { name: /Ghent run/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Other run/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Ghent run/ }));
    await waitFor(() => expect(screen.getByRole('switch', { name: 'Plot ndvi' })).toBeChecked());
    fireEvent.click(screen.getByRole('button', { name: 'Add Chart' }));
    await waitFor(() => expect(add).toHaveBeenCalled());
    const saved = JSON.stringify(add.mock.lastCall?.[0]);
    expect(saved).not.toContain('stats.csv');
    expect(saved).not.toContain('Ghent');
    expect(add.mock.lastCall?.[0].sources?.[0]?.url).toBeUndefined();
  });
});
