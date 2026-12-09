import { describe, it, expect } from 'vitest';
import { setErrorBars, toPlotlyErrorBar, hasErrorBars } from '../errorBars';

const rows = [{ sd: '1', lo: '0.5' }, { sd: 'x', lo: 2 }];

describe('error_y', () => {
  it('saves error bars as a Plotly error_y object naming the column', () => {
    expect(setErrorBars({ y: 'a' }, { array: 'sd' })).toEqual({ y: 'a', error_y: { type: 'data', visible: true, array: 'sd' } });
  });
  it('removes error_y entirely when cleared', () => {
    expect(setErrorBars({ y: 'a', error_y: { array: 'sd' } }, null)).toEqual({ y: 'a' });
  });
  it('drops the lower column when made symmetric again', () => {
    const t = setErrorBars({ error_y: { array: 'sd', symmetric: false, arrayminus: 'lo' } }, { symmetric: true });
    expect(t.error_y?.arrayminus).toBeUndefined();
  });
  it('resolves columns to values with styling defaults', () => {
    expect(toPlotlyErrorBar({ error_y: { array: 'sd' } }, rows)).toEqual({
      type: 'data', visible: true, symmetric: true, array: [1, null], thickness: 2, width: 4,
    });
  });
  it('resolves asymmetric lower values and colour', () => {
    const p = toPlotlyErrorBar({ error_y: { array: 'sd', symmetric: false, arrayminus: 'lo', color: '#f00', width: 0 } }, rows)!;
    expect(p.arrayminus).toEqual([0.5, 2]);
    expect(p.color).toBe('#f00');
    expect(p.width).toBe(0);
  });
  it('draws nothing when hidden or without a column', () => {
    expect(hasErrorBars({ error_y: { array: 'sd', visible: false } })).toBe(false);
    expect(toPlotlyErrorBar({ error_y: {} }, rows)).toBeUndefined();
  });
});
