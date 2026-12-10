import { afterEach, expect, it, vi } from 'vitest';
import { loadAlgorithmDefinition } from '../algorithmDefinition';
vi.mock('@/lib/catalogue/apexCatalogue', () => ({ getCachedEntries: () => null }));
afterEach(() => vi.unstubAllGlobals());
it('resolves an individual algorithm application link relative to its record', async () => {
  const fetcher = vi.fn(async (url: string) => ({ ok: true, json: async () => url.includes('/records/') ? { links: [{ rel: 'application', href: '../openeo_udp/custom.json' }] } : { process_graph: {} } }));
  vi.stubGlobal('fetch', fetcher);
  await loadAlgorithmDefinition({ serviceId: 'custom_stats', serviceProvider: 'custom_provider' });
  expect(fetcher.mock.calls[1][0]).toBe('https://raw.githubusercontent.com/ESA-APEx/apex_algorithms/main/algorithm_catalog/custom_provider/custom_stats/openeo_udp/custom.json');
});
it('reports failed definitions and retries rather than caching failures', async () => {
  const fetcher = vi.fn(async () => ({ ok: false, status: 404 }));
  vi.stubGlobal('fetch', fetcher);
  await expect(loadAlgorithmDefinition({}, 'https://example.org/missing.json')).rejects.toThrow('404');
  await expect(loadAlgorithmDefinition({}, 'https://example.org/missing.json')).rejects.toThrow('404');
  expect(fetcher).toHaveBeenCalledTimes(2);
});
