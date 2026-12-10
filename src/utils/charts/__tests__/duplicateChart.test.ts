import { describe, it, expect } from 'vitest';
import { duplicateChartConfig } from '../duplicateChart';

describe('duplicateChartConfig', () => {
  it('appends (Copy) to the title', () => {
    expect(duplicateChartConfig({ title: 'Land cover' } as any, 0).title).toBe('Land cover (Copy)');
  });
  it('names untitled charts by position', () => {
    expect(duplicateChartConfig({} as any, 2).title).toBe('Chart 3 (Copy)');
  });
  it('shares no nested objects with the original', () => {
    const original: any = { title: 'A', traces: [{ filter: { below: { percent: 5 } } }] };
    const copy: any = duplicateChartConfig(original, 0);
    copy.traces[0].filter.below.percent = 10;
    expect(original.traces[0].filter.below.percent).toBe(5);
  });
});
