import { describe, it, expect } from 'vitest';
import { evaluateExpressionColumn, validateExpression } from '../expression';

describe('chart trace expressions', () => {
  it('computes NDVI per row', () => {
    const rows = [{ B08_mean: '0.6', B04_mean: '0.2' }, { B08_mean: 0.3, B04_mean: 0.1 }];
    const out = evaluateExpressionColumn('(B08_mean - B04_mean) / (B08_mean + B04_mean)', rows);
    expect(out[0]).toBeCloseTo(0.5);
    expect(out[1]).toBeCloseTo(0.5);
  });
  it('respects operator precedence and unary minus', () => {
    expect(evaluateExpressionColumn('-a + b * 2', [{ a: 1, b: 3 }])).toEqual([5]);
  });
  it('gives a gap for missing values and division by zero', () => {
    expect(evaluateExpressionColumn('a / b', [{ a: 1, b: 0 }, { a: '', b: 2 }])).toEqual([null, null]);
  });
  it('rejects anything beyond standard arithmetic', () => {
    expect(validateExpression('a ^ 2', ['a']).ok).toBe(false);
    expect(validateExpression('sqrt(a)', ['a']).ok).toBe(false);
  });
  it('reports unknown columns', () => {
    expect(validateExpression('a - c', ['a', 'b']).unknown).toEqual(['c']);
  });
});
