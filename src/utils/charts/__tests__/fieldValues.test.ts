import { describe, it, expect } from 'vitest';
import { toggleFieldSelection } from '../fieldValues';

describe('toggleFieldSelection', () => {
  const all = ['Tree cover', 'Shrubland', 'Grassland'];
  it('keeps selected fields in list order', () => {
    expect(toggleFieldSelection(all, ['Grassland'], 'Tree cover', true)).toEqual(['Tree cover', 'Grassland']);
  });
  it('removes a field switched off', () => {
    expect(toggleFieldSelection(all, ['Tree cover', 'Grassland'], 'Tree cover', false)).toEqual(['Grassland']);
  });
  it('keeps saved fields not in the list', () => {
    expect(toggleFieldSelection(all, ['Custom'], 'Shrubland', true)).toEqual(['Shrubland', 'Custom']);
  });
});
