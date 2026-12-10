import { describe, expect, it } from 'vitest';
import { ChartConfigSchema } from '@/schemas/configSchema';

describe('bar chart styling configuration', () => {
  it('preserves bar appearance, arrangement, spacing, and orientation', () => {
    const chart = {
      chartType: 'xy',
      x: 'category',
      traces: [{
        y: 'value',
        type: 'bar',
        textposition: 'outside',
        texttemplate: '%{label}: %{value}',
        marker: {
          color: '#ef4444',
          opacity: 0.65,
          line: { color: '#7f1d1d', width: 1.5 },
        },
        bar: { orientation: 'h' },
      }],
      layout: {
        barmode: 'stack',
        bargap: 0.25,
        bargroupgap: 0.1,
        yaxis: { showticklabels: false },
      },
      sources: [{ type: 'externalURL', url: 'https://example.com/data.csv', format: 'csv' }],
    };

    const result = ChartConfigSchema.safeParse(chart);
    expect(result.success).toBe(true);
    if (result.success) expect(JSON.parse(JSON.stringify(result.data))).toEqual(chart);
  });

  it('rejects opacity outside the 0–100% range', () => {
    const result = ChartConfigSchema.safeParse({
      traces: [{ type: 'bar', marker: { opacity: 1.5 } }],
    });
    expect(result.success).toBe(false);
  });
});
