import React, { useState } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import WorkflowsTab from '../WorkflowsTab';
import { useWorkflowActions } from '@/hooks/useWorkflowActions';
import type { WorkflowItem } from '@/types/dataSource';
import definition from '@/utils/charts/__tests__/fixtures/timeseries_statistics.json';

vi.mock('@/contexts/ConfigContext', () => ({ useConfig: () => ({ dispatch: vi.fn() }) }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock('@/components/charts/PlotlyChartViewer', () => ({ PlotlyChartViewer: () => null }));
vi.mock('@/components/layers/components/LayerDescriptionAttributionDisplay', () => ({ default: () => null }));
vi.mock('@/components/layers/components/LayerDataVisualisationSection', () => ({ default: () => null }));
vi.mock('@/components/layers/components/LayerLegendSection', () => ({ default: () => null }));
vi.mock('@/components/layers/components/LayerControlsDisplay', () => ({ default: () => null }));
vi.mock('@/components/layers/components/BandLabelEditorDialog', () => ({ BandLabelEditorDialog: () => null }));

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => definition })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function Harness() {
  const [workflows, setWorkflows] = useState<WorkflowItem[]>([{ serviceId: 'timeseries_statistics', serviceTitle: 'Statistics', serviceProvider: 'vito' }]);
  const actions = useWorkflowActions({ config: { workflows }, dispatch: action => setWorkflows(action.payload) });
  return <><WorkflowsTab {...actions} services={[]} /><output data-testid="saved">{JSON.stringify(workflows)}</output></>;
}

it('adds, duplicates, edits and removes a chart through the workflow card and dialog', async () => {
  render(<Harness />);
  fireEvent.click(screen.getByRole('button', { name: /^Statistics$/ }));
  fireEvent.click(screen.getByRole('button', { name: /^Add Chart$/ }));
  await waitFor(() => expect(screen.getByRole('switch', { name: 'Plot B04_mean' })).toBeInTheDocument());
  fireEvent.click(screen.getByRole('switch', { name: 'Plot B04_mean' }));
  fireEvent.mouseDown(screen.getByRole('tab', { name: 'Chart Title' }), { button: 0, ctrlKey: false });
  fireEvent.change(screen.getByLabelText('Main Title (optional)'), { target: { value: 'Red mean' } });
  fireEvent.click(screen.getByRole('button', { name: /^Add Chart$/ }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  const saved = () => JSON.parse(screen.getByTestId('saved').textContent || '[]')[0];
  expect(saved().charts[0].sources[0].url).toBeUndefined();
  fireEvent.click(screen.getByRole('button', { name: 'Duplicate Red mean' }));
  expect(saved().charts.map((c: any) => c.title)).toEqual(['Red mean', 'Red mean (Copy)']);
  fireEvent.click(screen.getAllByRole('button', { name: /^Edit$/ })[1]);
  fireEvent.change(screen.getByLabelText('Main Title (optional)'), { target: { value: 'Adapted' } });
  fireEvent.click(screen.getByRole('button', { name: 'Update Chart' }));
  expect(saved().charts.map((c: any) => c.title)).toEqual(['Red mean', 'Adapted']);
  expect(screen.getByText('Adapted', { exact: true })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Delete Adapted' }));
  expect(saved().charts.map((c: any) => c.title)).toEqual(['Red mean']);
  fireEvent.click(screen.getByRole('button', { name: 'Use automatic charts' }));
  expect(saved().charts).toBeUndefined();
  fireEvent.click(screen.getByRole('button', { name: 'Disable charts' }));
  expect(saved().charts).toEqual([]);
});
