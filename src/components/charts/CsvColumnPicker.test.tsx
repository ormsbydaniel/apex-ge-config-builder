import React, { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { ChartConfig } from '@/types/chart';
import { CsvColumnPicker } from './CsvColumnPicker';

afterEach(cleanup);

function Harness() {
  const [config, setConfig] = useState<ChartConfig>({
    x: 'date', traces: [
      { y: 'temperature', name: 'Air temperature', type: 'bar', orientation: 'h', line: { color: 'red', width: 4 }, filter: { below: { value: 10 } } },
      { expression: '[temperature] * 2', name: 'Double', type: 'scatter' },
    ],
  });
  return <>
    <CsvColumnPicker config={config} columns={['date', 'temperature', 'humidity']} onConfigChange={setConfig} />
    <output data-testid="config">{JSON.stringify(config)}</output>
  </>;
}

describe('CSV bulk column selection', () => {
  it('turns all columns on without adding the X column or duplicating existing traces', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'All on' }));
    fireEvent.click(screen.getByRole('button', { name: 'All on' }));
    const config = JSON.parse(screen.getByTestId('config').textContent ?? '{}');
    expect(config.traces.map((trace: { y?: string }) => trace.y)).toEqual(['temperature', undefined, 'humidity']);
    expect(config.traces[2].orientation).toBe('h');
    expect(screen.getByRole('switch', { name: 'Plot humidity' })).toBeChecked();
  });

  it('turns all columns off, preserves expressions and restores styling and filters on All on', () => {
    render(<Harness />);
    const initial = JSON.parse(screen.getByTestId('config').textContent ?? '{}');
    fireEvent.click(screen.getByRole('button', { name: 'All off' }));
    expect(JSON.parse(screen.getByTestId('config').textContent ?? '{}').traces).toEqual([initial.traces[1]]);
    expect(screen.getByRole('switch', { name: 'Plot temperature' })).not.toBeChecked();
    fireEvent.click(screen.getByRole('button', { name: 'All on' }));
    const restored = JSON.parse(screen.getByTestId('config').textContent ?? '{}');
    expect(restored.traces[1]).toEqual(initial.traces[0]);
    expect(screen.getByRole('switch', { name: 'Plot humidity' })).toBeChecked();
  });
});