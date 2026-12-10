import { describe, expect, it } from 'vitest';
import timeseries from './fixtures/timeseries_statistics.json';
import worldcover from './fixtures/worldcover_statistics.json';
import { algorithmSampleData, inspectAlgorithmDefinition } from '../algorithmDefinition';
import { saveWorkflowChart } from '../workflowChart';

describe('algorithm definition inspection', () => {
  it('derives deduplicated temporal statistics columns from parameter defaults', () => {
    const result = inspectAlgorithmDefinition(timeseries);
    expect(result.format).toBe('CSV');
    expect(result.defaultX).toBe('date');
    expect(result.columns).toEqual(['date', 'B04_min', 'B08_min', 'B04_max', 'B08_max', 'B04_mean', 'B08_mean', 'B04_sd', 'B08_sd', 'B04_q10', 'B08_q10', 'B04_q50', 'B08_q50', 'B04_q90', 'B08_q90']);
  });
  it('uses final output labels rather than superseded intermediate names', () => {
    const definition = { process_graph: {
      before: { process_id: 'rename_labels', arguments: { dimension: 'bands', target: ['old'] } },
      after: { process_id: 'rename_labels', arguments: { data: { from_node: 'before' }, dimension: 'bands', target: ['new'] } },
      save: { process_id: 'save_result', arguments: { data: { from_node: 'after' }, format: 'CSV' }, result: true },
    } };
    expect(inspectAlgorithmDefinition(definition).columns).toEqual(['new']);
  });
  it('uses explicit sample parameter values', () => {
    expect(inspectAlgorithmDefinition(timeseries, { bands: ['B02'] }).columns).toContain('B02_mean');
  });
  it('keeps literal output labels as wide columns', () => {
    const result = inspectAlgorithmDefinition(worldcover);
    expect(result.temporal).toBe(false);
    expect(result.columns).toHaveLength(11);
    expect(result.columns).toContain('treecover');
    expect(algorithmSampleData(result).data).toHaveLength(4);
  });
  it('ignores disconnected nodes and non-CSV output', () => {
    const graph = { process_graph: { orphan: { process_id: 'rename_labels', arguments: { dimension: 'bands', target: ['x'] } }, save: { process_id: 'save_result', arguments: { format: 'GTiff' }, result: true } } };
    expect(inspectAlgorithmDefinition(graph)).toMatchObject({ format: 'GTiff', columns: [] });
  });
});

describe('workflow chart saving', () => {
  it('removes the first source URL while retaining source settings and additional sources', () => {
    expect(saveWorkflowChart({ sources: [{ type: 'lookupURL', url: 'https://signed', field: 'x', sortRows: 'x' }, { type: 'externalURL', url: 'https://second' }] })).toEqual({
      x: 'date', sources: [{ type: 'externalURL', format: 'csv', sortRows: 'x' }, { type: 'externalURL', url: 'https://second' }],
    });
  });
});
