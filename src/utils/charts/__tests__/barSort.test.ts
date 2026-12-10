import { describe, it, expect } from 'vitest';
import { isSortedByLargest, setSortByLargest } from '../barSort';

const vertical: any = { traces: [{ type: 'bar', y: 'value' }], layout: { xaxis: { tickangle: -45 } } };
const horizontal: any = { traces: [{ type: 'bar', y: 'value', orientation: 'h' }] };

describe('sort by largest', () => {
  it('sorts vertical bars largest first on the x axis', () => {
    const c = setSortByLargest(vertical, true);
    expect(c.layout?.xaxis?.categoryorder).toBe('total descending');
    expect(c.layout?.xaxis?.tickangle).toBe(-45);
    expect(isSortedByLargest(c)).toBe(true);
  });
  it('puts the largest horizontal bar at the top', () => {
    const c = setSortByLargest(horizontal, true);
    expect(c.layout?.yaxis?.categoryorder).toBe('total ascending');
    expect(isSortedByLargest(c)).toBe(true);
  });
  it('turning off restores the field order', () => {
    const c = setSortByLargest(setSortByLargest(horizontal, true), false);
    expect(c.layout?.yaxis).toBeUndefined();
    expect(isSortedByLargest(c)).toBe(false);
  });
  it('treats CSV horizontal bars (bar.orientation) as horizontal', () => {
    const csv: any = { traces: [{ type: 'bar', y: 'count', bar: { orientation: 'h' } }] };
    expect(setSortByLargest(csv, true).layout?.yaxis?.categoryorder).toBe('total ascending');
  });
});
