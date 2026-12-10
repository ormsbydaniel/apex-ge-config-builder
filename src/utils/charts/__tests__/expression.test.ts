import { describe, it, expect } from 'vitest';
import { evaluateExpressionColumn, formatColumnReference, formatExpression, parseExpression, validateExpression } from '../expression';

describe('chart trace expressions', () => {
  it('distinguishes the 2025 column from the integer 2025', () => {
    const rows = [{ '2025': 0 }, { '2025': '0.4118255466890438' }];
    expect(evaluateExpressionColumn('[2025] + 100', rows)).toEqual([100, 100.41182554668904]);
    expect(evaluateExpressionColumn('2025 + 100', rows)).toEqual([2125, 2125]);
    expect(validateExpression('[2025] + 100', ['2025']).ok).toBe(true);
  });
  it('supports arithmetic between year columns', () => {
    expect(evaluateExpressionColumn('[2025] - [2001]', [{ '2025': 250, '2001': 50 }])).toEqual([200]);
  });
  it('supports exact column names containing spaces, punctuation, and closing brackets', () => {
    expect(evaluateExpressionColumn('[CO2 (kt)] + [MONTH-DAY] + [value]]]', [{ 'CO2 (kt)': 2, 'MONTH-DAY': 3, 'value]': 4 }])).toEqual([9]);
  });
  it('quotes ambiguous inserted column references and preserves them when formatting', () => {
    expect(formatColumnReference('2025')).toBe('[2025]');
    expect(formatColumnReference('MONTH-DAY')).toBe('[MONTH-DAY]');
    expect(formatColumnReference('Mean')).toBe('[Mean]');
    expect(formatColumnReference('value]')).toBe('[value]]]');
    expect(formatExpression(parseExpression('[2025] + 100'))).toBe('[2025] + 100');
  });
  it('validates bracketed names and rejects malformed references', () => {
    expect(validateExpression('[2024]', ['2025']).unknown).toEqual(['2024']);
    expect(validateExpression('[2025', ['2025']).ok).toBe(false);
    expect(validateExpression('[] + 1', ['2025']).ok).toBe(false);
    expect(evaluateExpressionColumn('[2025] / 0', [{ '2025': 1 }])).toEqual([null]);
  });
  it('computes NDVI per row', () => {
    const rows = [{ B08_mean: '0.6', B04_mean: '0.2' }, { B08_mean: 0.3, B04_mean: 0.1 }];
    const out = evaluateExpressionColumn('([B08_mean] - [B04_mean]) / ([B08_mean] + [B04_mean])', rows);
    expect(out[0]).toBeCloseTo(0.5);
    expect(out[1]).toBeCloseTo(0.5);
  });
  it('respects operator precedence and unary minus', () => {
    expect(evaluateExpressionColumn('-[a] + [b] * 2', [{ a: 1, b: 3 }])).toEqual([5]);
  });
  it('gives a gap for missing values and division by zero', () => {
    expect(evaluateExpressionColumn('[a] / [b]', [{ a: 1, b: 0 }, { a: '', b: 2 }])).toEqual([null, null]);
  });
  it('rejects anything beyond standard arithmetic', () => {
    expect(validateExpression('[a] ^ 2', ['a']).ok).toBe(false);
    expect(validateExpression('sqrt([a])', ['a']).ok).toBe(false);
  });
  it('rejects unbracketed names with the Explorer hint', () => {
    expect(validateExpression('B08_mean * 2', ['B08_mean']).error).toBe('Unquoted name "B08_mean" in expression; write it as [B08_mean]');
  });
  it('reports unknown columns', () => {
    expect(validateExpression('[a] - [c]', ['a', 'b']).unknown).toEqual(['c']);
  });
});
