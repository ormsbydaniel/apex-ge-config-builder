import { describe, it, expect } from 'vitest';
import { matchCategoryColors, pieTraceProps, setSliceColor, resetSliceColor, isSliceOverridden } from '../pieStyle';

const cats = [{ label: 'Tree cover', value: 10, color: '#006400' }, { label: 'Shrubland', value: 20, color: '#FFBB22' }];

describe('pie styling', () => {
  it('matches category colours to fields by label', () => {
    expect(matchCategoryColors(['tree cover', 'Shrubland'], cats)).toEqual(['#006400', '#FFBB22']);
  });
  it('returns null when no field matches a category', () => {
    expect(matchCategoryColors(['Water'], cats)).toBeNull();
  });
  it('trace marker colours take precedence over category colours', () => {
    const p = pieTraceProps({ marker: { colors: ['#000000'] } as any }, ['Tree cover'], cats);
    expect(p.marker.colors).toEqual(['#000000']);
  });
  it('falls back to category colours when the trace sets none', () => {
    const p = pieTraceProps({}, ['Tree cover'], cats);
    expect(p.marker.colors).toEqual(['#006400']);
  });
  it('changing one slice keeps the others at their category colours', () => {
    expect(setSliceColor({}, ['Tree cover', 'Shrubland'], cats, 1, '#ff0000')).toEqual(['#006400', '#ff0000']);
  });
  it('uses trace marker colours when no categories match', () => {
    const p = pieTraceProps({ marker: { colors: ['#000000'] } as any }, ['Water'], cats);
    expect(p.marker.colors).toEqual(['#000000']);
  });
});

describe('pie label position', () => {
  it('passes inside/outside to Plotly and omits auto', () => {
    expect(pieTraceProps({ textposition: 'inside' }, []).textposition).toBe('inside');
    expect('textposition' in pieTraceProps({ textposition: 'auto' }, [])).toBe(false);
  });
});

describe('per-slice colour reset', () => {
  const c = [{ value: 10, label: 'Tree cover', color: '#006400' }, { value: 20, label: 'Shrubland', color: '#ffbb22' }] as any;
  const f = ['Tree cover', 'Shrubland'];
  it('resets one slice and keeps the other override', () => {
    const t = { marker: { colors: ['#ff0000', '#00ff00'] } } as any;
    expect(resetSliceColor(t, f, c, 0)).toEqual(['#006400', '#00ff00']);
    expect(isSliceOverridden(t, f, c, 0)).toBe(true);
  });
  it('drops marker colours once no slice is overridden', () => {
    expect(resetSliceColor({ marker: { colors: ['#ff0000', '#ffbb22'] } } as any, f, c, 0)).toBeUndefined();
  });
});
