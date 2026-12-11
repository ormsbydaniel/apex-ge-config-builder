import { describe, it, expect } from 'vitest';
import { firstCsvAsset, runsForAlgorithm } from '../workflowResults';

describe('firstCsvAsset', () => {
  it('picks the first CSV result and ignores other outputs', () => {
    const results = { assets: {
      map: { href: 'https://x/out.tif', type: 'image/tiff; application=geotiff' },
      stats: { href: 'https://x/stats.csv', type: 'text/csv' },
      other: { href: 'https://x/other.csv', type: 'text/csv' },
    } };
    expect(firstCsvAsset(results)?.key).toBe('stats');
  });
  it('finds CSV results on features and uses the https alternate of s3 links', () => {
    const results = { features: [{ assets: { t: { href: 's3://b/t.csv', type: 'text/csv', alternate: { https: { href: 'https://b/t.csv' } } } } }] };
    expect(firstCsvAsset(results)?.href).toBe('https://b/t.csv');
  });
  it('returns null when a run has no CSV result', () => {
    expect(firstCsvAsset({ assets: { map: { href: 'https://x/a.tif', type: 'image/tiff' } } })).toBeNull();
  });
});

describe('runsForAlgorithm', () => {
  const app = 'https://raw.githubusercontent.com/x/timeseries_statistics.json';
  const jobs = [
    { id: 3, service: { application: 'https://y/other.json' } },
    { id: 1, service: { application: app } },
    { id: 7, service: { application: app } },
  ];
  it('lists only runs of this algorithm, newest first', () => {
    expect(runsForAlgorithm(jobs, { serviceId: 'timeseries_statistics' }).map(j => j.id)).toEqual([7, 1]);
    expect(runsForAlgorithm(jobs, { serviceDetails: { application: app } }).map(j => j.id)).toEqual([7, 1]);
  });
});
