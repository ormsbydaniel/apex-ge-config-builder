import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChartSourceForm } from '../ChartSourceForm';

vi.mock('@/contexts/ConfigContext', () => ({ useConfig: () => ({ dispatch: vi.fn() }) }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock('@/components/charts/PlotlyChartViewer', () => ({ PlotlyChartViewer: () => null }));
vi.mock('../BandLabelEditorDialog', () => ({ BandLabelEditorDialog: () => null }));

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const renderForm = () => render(<ChartSourceForm services={[]} onAddChart={vi.fn()} onUpdateChart={vi.fn()} onCancel={vi.fn()} />);
const next = () => screen.getByRole('button', { name: /Next: Configure chart/ });

describe('chart recipe page', () => {
  it('shows guidance on click without advancing, then Next opens the editor', () => {
    renderForm();
    expect(screen.getByRole('region', { name: 'CSV file(s) guidance' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Field Values/ }));
    expect(screen.getByRole('region', { name: 'Field Values guidance' })).toBeTruthy();
    expect(next()).toBeTruthy();
    fireEvent.click(next());
    expect(screen.queryByRole('region', { name: 'Field Values guidance' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Add Chart' })).toBeTruthy();
  });

  it('disables Next and warns when the layer cannot use Pixel Time Series', () => {
    renderForm();
    fireEvent.click(screen.getByRole('button', { name: /Pixel Time Series/ }));
    expect(screen.getByRole('alert').textContent).toMatch(/only one dated COG/);
    expect((next() as HTMLButtonElement).disabled).toBe(true);
  });
});
