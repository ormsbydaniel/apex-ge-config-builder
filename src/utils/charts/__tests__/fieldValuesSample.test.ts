import { describe, it, expect } from 'vitest';
import { featureValues, featureLabel } from '../fieldValuesSample';

describe('featureValues', () => {
  it('reads numbers and numeric strings in field order', () => {
    expect(featureValues({ properties: { a: 2, b: '3.5' } }, ['b', 'a'])).toEqual({ values: [3.5, 2], missing: 0 });
  });
  it('counts missing or non-numeric fields as 0', () => {
    expect(featureValues({ properties: { a: 'x', c: null } }, ['a', 'b', 'c'])).toEqual({ values: [0, 0, 0], missing: 3 });
  });
});

describe('featureLabel', () => {
  it('prefers a name-like property, then id, then position', () => {
    expect(featureLabel({ id: 7, properties: { Name: 'Milano' } }, 0)).toBe('Milano');
    expect(featureLabel({ id: 7, properties: {} }, 0)).toBe('7');
    expect(featureLabel({ properties: {} }, 2)).toBe('Feature 3');
  });
});
