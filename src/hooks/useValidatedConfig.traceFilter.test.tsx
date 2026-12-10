import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useValidatedConfig } from './useValidatedConfig';
import { applyExportTransformations } from '@/utils/exportTransformations';

const { chart } = vi.hoisted(() => ({ chart: {
  chartType: 'pie', pie: { labels: 'category', values: 'amount' },
  traces: [{ type: 'pie', y: 'amount', filter: { exclude: { values: [0, -9999] }, below: { percent: 2, groupAs: 'Minor' }, maxItems: { count: 8, groupAs: 'Other' } } }],
  sources: [{ type: 'externalURL', url: 'https://example.com/data.csv', format: 'csv' }],
} }));
vi.mock('@/contexts/ConfigContext', () => ({ useConfig: () => ({ dispatch: vi.fn(), config: {
  version: '1', services: [], sources: [{ id: 'test', name: 'Test', data: [{ url: 'https://example.com/data.geojson', format: 'geojson', zIndex: 1 }], charts: [chart] }],
} }) }));

describe('chart filter persistence', () => {
  it('preserves per-trace rules through context normalization, export and JSON reload', () => {
    const { result } = renderHook(useValidatedConfig);
    expect(result.current.config.sources[0].charts?.[0]).toEqual(chart);
    const exported = applyExportTransformations(result.current.config, { sortToMatchUiOrder: true });
    expect(JSON.parse(JSON.stringify(exported)).sources[0].charts[0]).toEqual(chart);
  });
});