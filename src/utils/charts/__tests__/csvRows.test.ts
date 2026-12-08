import { describe, it, expect } from 'vitest';
import { sortRowsByX, errorYValues } from '../csvRows';

describe('sortRowsByX', () => {
  it('sorts numeric X values numerically, not as text', () => {
    const rows = [{ x: '10' }, { x: '2' }, { x: '1' }];
    expect(sortRowsByX(rows, 'x').map(r => r.x)).toEqual(['1', '2', '10']);
  });
  it('sorts dates chronologically', () => {
    const rows = [{ d: '2024-03-01' }, { d: '2023-12-31' }, { d: '2024-01-15' }];
    expect(sortRowsByX(rows, 'd').map(r => r.d)).toEqual(['2023-12-31', '2024-01-15', '2024-03-01']);
  });
  it('keeps empty X values last and preserves order of ties', () => {
    const rows = [{ x: '', id: 'a' }, { x: 1, id: 'b' }, { x: 1, id: 'c' }];
    expect(sortRowsByX(rows, 'x').map(r => r.id)).toEqual(['b', 'c', 'a']);
  });
  it('does not mutate the input', () => {
    const rows = [{ x: 2 }, { x: 1 }];
    sortRowsByX(rows, 'x');
    expect(rows[0].x).toBe(2);
  });
});

describe('errorYValues', () => {
  it('reads numbers and leaves non-numeric cells without a bar', () => {
    expect(errorYValues([{ e: '0.5' }, { e: 'n/a' }, { e: 2 }], 'e')).toEqual([0.5, null, 2]);
  });
});
