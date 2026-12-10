import { describe, expect, it } from 'vitest';
import { ChartConfigSchema } from '../configSchema';

describe('CSV pie chart schema', () => {
  it('preserves pie label, sorting, colour and border options', () => {
    const config = {
      chartType: 'pie',
      pie: {
        labels: 'category',
        values: 'amount',
        hole: 0.4,
        textinfo: 'label+percent',
        textposition: 'outside',
        sort: false,
        colors: ['#111111', '#222222'],
        marker: { line: { color: '#333333', width: 2 } },
      },
    };

    expect(ChartConfigSchema.parse(config)).toEqual(config);
  });
});
