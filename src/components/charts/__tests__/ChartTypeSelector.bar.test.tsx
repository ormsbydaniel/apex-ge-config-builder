import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BarLayoutControls } from '../BarLayoutControls';
import { ChartTypeSelector } from '../ChartTypeSelector';
import { ChartConfig } from '@/types/chart';

// jsdom lacks ResizeObserver, which the Radix sliders use.
class ResizeObserverStub { observe() {} unobserve() {} disconnect() {} }
(globalThis as unknown as { ResizeObserver?: unknown }).ResizeObserver ??= ResizeObserverStub;

const verticalBarConfig: ChartConfig = {
  chartType: 'xy',
  traces: [{ y: 'value', type: 'bar', bar: { orientation: 'v' } }],
  layout: { barmode: 'group', bargap: 0.2 },
};

describe('compact bar chart controls', () => {
  it.each([false, true])('keeps Histogram unavailable (Field Values: %s)', (restrictToPie) => {
    const onChange = vi.fn();
    render(<ChartTypeSelector config={verticalBarConfig} onChange={onChange} restrictToPie={restrictToPie} />);

    const histogram = screen.getByRole('button', { name: 'Histogram' });
    expect(histogram).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(histogram);
    fireEvent.keyDown(histogram, { key: 'Enter' });
    fireEvent.keyDown(histogram, { key: ' ' });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('changes every series to horizontal bars from the top chart-type selector', () => {
    const onChange = vi.fn();
    render(<ChartTypeSelector config={verticalBarConfig} onChange={onChange} />);

    fireEvent.click(screen.getByRole('radio', { name: 'Bar (horizontal)' }));

    const updated = onChange.mock.calls[0][0] as ChartConfig;
    expect(updated.traces?.every(trace => trace.type === 'bar' && trace.bar?.orientation === 'h')).toBe(true);
    expect(updated.layout?.barmode).toBe('group');
  });

  it('moves hidden category labels to the Y axis when bars become horizontal', () => {
    const onChange = vi.fn();
    render(<ChartTypeSelector
      config={{
        ...verticalBarConfig,
        traces: [{ y: 'value', type: 'bar', bar: { orientation: 'v' }, textposition: 'outside', texttemplate: '%{label}' }],
        layout: { xaxis: { showticklabels: false, showgrid: true } },
      }}
      onChange={onChange}
    />);

    fireEvent.click(screen.getByRole('radio', { name: 'Bar (horizontal)' }));

    const updated = onChange.mock.calls[0][0] as ChartConfig;
    expect(updated.layout?.yaxis?.showticklabels).toBe(false);
    expect(updated.layout?.xaxis).toEqual({ showgrid: true });
  });

  it('keeps arrangement compact and hides spacing until requested', () => {
    const onChange = vi.fn();
    render(<BarLayoutControls config={verticalBarConfig} onChange={onChange} />);

    expect(screen.queryByLabelText('Spacing between categories')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Bar orientation')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: 'Stacked bars' }));
    expect(onChange.mock.calls[0][0].layout.barmode).toBe('stack');

    fireEvent.click(screen.getByRole('button', { name: 'Spacing settings' }));
    expect(screen.getByLabelText('Spacing between categories')).toBeInTheDocument();
    expect(screen.getByLabelText('Spacing between bars in a group')).toBeInTheDocument();
  });
});
