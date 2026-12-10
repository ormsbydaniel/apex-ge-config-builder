import React, { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TraceFilterEditor } from '../TraceFilterEditor';
import type { ChartConfig } from '@/types/chart';

afterEach(cleanup);
function mount(config: ChartConfig) {
  const save = vi.fn();
  function Editor() {
    const [value, setValue] = useState(config);
    return <TraceFilterEditor config={value} onChange={next => { save(next); setValue(next); }} />;
  }
  render(<Editor />);
  return save;
}
describe('trace filter controls', () => {
  it('sets and removes the agreed rules with valid defaults', () => {
    const save = mount({ traces: [{ type: 'bar', y: 'area' }], sources: [{ type: 'externalURL' }] });
    fireEvent.click(screen.getByRole('switch', { name: 'Exclude values' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Values to exclude' }), { target: { value: '0, -9999' } });
    fireEvent.click(screen.getByRole('switch', { name: 'Filter small values' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Keep largest items' }));
    expect(save.mock.lastCall?.[0].traces[0].filter).toEqual({ exclude: { values: [0, -9999] }, below: { percent: 2, groupAs: 'Other' }, maxItems: { count: 8 } });
    fireEvent.click(screen.getByRole('switch', { name: 'Exclude values' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Filter small values' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Keep largest items' }));
    expect(save.mock.lastCall?.[0].traces[0].filter).toBeUndefined();
  });
  it('edits only the selected series', () => {
    const save = mount({ traces: [{ type: 'bar', y: 'first' }, { type: 'bar', y: 'second' }] });
    fireEvent.click(screen.getByRole('button', { name: 'second' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Keep largest items' }));
    expect(save.mock.lastCall?.[0].traces[0].filter).toBeUndefined();
    expect(save.mock.lastCall?.[0].traces[1].filter).toEqual({ maxItems: { count: 8 } });
  });
  it('creates a CSV pie filter trace without changing pie presentation', () => {
    const save = mount({ pie: { labels: 'category', values: 'amount', hole: 0.3 }, sources: [{ type: 'lookupURL' }] });
    fireEvent.click(screen.getByRole('switch', { name: 'Filter small values' }));
    expect(save.mock.lastCall?.[0].traces).toEqual([{ type: 'pie', y: 'amount', filter: { below: { percent: 2, groupAs: 'Other' } } }]);
    expect(save.mock.lastCall?.[0].pie.hole).toBe(0.3);
  });
  it.each(['pixelValues', 'pixelTimeSeries'] as const)('never creates grouping settings for %s', type => {
    const save = mount({ traces: [{ type: 'scatter' }], sources: [{ type }] });
    fireEvent.click(screen.getByRole('switch', { name: 'Filter small values' }));
    expect(save.mock.lastCall?.[0].traces[0].filter).toEqual({ below: { percent: 2 } });
    expect(screen.queryByRole('switch', { name: 'Group removed categories' })).toBeNull();
  });
});