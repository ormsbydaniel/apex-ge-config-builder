import { describe, expect, it } from 'vitest';
import { isUrlLike, rankLookupFields } from '../lookupUrl';

describe('rankLookupFields', () => {
  it('puts fields holding CSV URLs first and keeps only URL samples', () => {
    const ranked = rankLookupFields([
      { name: 'name', type: 'string', categories: [{ value: 'UK', count: 1 }] },
      { name: 'Population statistics', type: 'string', categories: [
        { value: 'https://x.org/UK.csv', count: 1 }, { value: 'https://x.org/FR.csv', count: 1 }, { value: '', count: 1 },
      ] },
      { name: 'pop', type: 'number' },
    ]);
    expect(ranked.map(r => r.name)).toEqual(['Population statistics', 'name']);
    expect(ranked[0].urls).toEqual(['https://x.org/UK.csv', 'https://x.org/FR.csv']);
    expect(ranked[1].looksLikeUrl).toBe(false);
  });

  it('recognises absolute and root-relative URLs only', () => {
    expect(isUrlLike('https://a.b/c.csv')).toBe(true);
    expect(isUrlLike('/data/c.csv')).toBe(true);
    expect(isUrlLike('United Kingdom')).toBe(false);
  });
});
