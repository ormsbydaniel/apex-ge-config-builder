import React, { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpectralSeriesToggle } from '../SpectralSeriesToggle';
import { ChartConfig, ChartTrace } from '@/types/chart';

afterEach(cleanup);

const original: ChartTrace = { name: 'Reflectance', type: 'scatter', mode: 'lines', line: { width: 3 } };
const expression: ChartTrace = { name: 'Scaled', type: 'scatter', expression: '[value] * 1000' };

describe('spectral original series', () => {
  function setup(traces: ChartConfig['traces']) {
    const saved = vi.fn();
    function Editor() {
      const [config, setConfig] = useState<ChartConfig>({ sources: [{ type: 'pixelValues' }], traces });
      return <SpectralSeriesToggle config={config} onConfigChange={next => { saved(next); setConfig(next); }} />;
    }
    render(<Editor />);
    return saved;
  }

  it('saves only the expression when the original is switched off', () => {
    const saved = setup([original, expression]);
    fireEvent.click(screen.getByRole('switch'));
    expect(saved.mock.lastCall?.[0].traces).toEqual([expression]);
    expect(saved.mock.lastCall?.[0].sources).toEqual([{ type: 'pixelValues' }]);
  });

  it('restores original styling without changing the expression', () => {
    const saved = setup([original, expression]);
    fireEvent.click(screen.getByRole('switch'));
    fireEvent.click(screen.getByRole('switch'));
    expect(saved.mock.lastCall?.[0].traces).toEqual([original, expression]);
  });

  it('does not remove the only series before an expression exists', () => {
    const saved = setup([original]);
    fireEvent.click(screen.getByRole('switch'));
    expect(saved).not.toHaveBeenCalled();
  });

  it('reopens expression-only charts without adding an original trace', () => {
    const saved = setup([expression]);
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('false');
    expect(saved).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('switch'));
    expect(saved.mock.lastCall?.[0].traces).toEqual([
      { name: 'Reflectance', type: 'scatter', mode: 'lines' }, expression,
    ]);
  });
});