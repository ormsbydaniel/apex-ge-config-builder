import { getCachedEntries } from '@/lib/catalogue/apexCatalogue';
import type { ParsedCSVData } from '@/utils/csvParser';

export interface AlgorithmChartContext {
  serviceId?: string;
  serviceProvider?: string;
  serviceTitle?: string;
  /** Used only to match previous runs to this algorithm. */
  application?: string;
  serviceDetails?: { application?: string };
}
export interface AlgorithmInspection {
  format?: string;
  columns: string[];
  temporal: boolean;
  defaultX?: string;
}
type Json = Record<string, unknown>;
const object = (value: unknown): Json => value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Json : {};
const strings = (value: unknown): string[] => Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];

/** Conservative static inspection, never execution of a contributed process graph. */
export function inspectAlgorithmDefinition(definition: unknown, overrides: Json = {}): AlgorithmInspection {
  const doc = object(definition);
  const graph = object(doc.process_graph);
  const parameters: Json = {};
  if (Array.isArray(doc.parameters)) for (const value of doc.parameters) {
    const p = object(value);
    if (typeof p.name === 'string') parameters[p.name] = p.default;
  }
  Object.assign(parameters, overrides);
  const roots = Object.keys(graph).filter(key => object(graph[key]).result === true);
  const connected = new Set<string>();
  const collect = (value: unknown, depth = 0): void => {
    if (depth > 80) return;
    if (Array.isArray(value)) { value.forEach(v => collect(v, depth + 1)); return; }
    const obj = object(value);
    if (typeof obj.from_node === 'string' && !connected.has(obj.from_node) && graph[obj.from_node]) {
      connected.add(obj.from_node);
      collect(object(graph[obj.from_node]).arguments, depth + 1);
    }
    Object.values(obj).forEach(v => { if (v && typeof v === 'object') collect(v, depth + 1); });
  };
  roots.forEach(key => { connected.add(key); collect(object(graph[key]).arguments); });
  const nodes = [...connected].map(key => object(graph[key]));
  const output = roots.map(key => object(graph[key])).find(n => n.process_id === 'save_result');
  const format = object(output?.arguments).format;
  const result: AlgorithmInspection = { format: typeof format === 'string' ? format : undefined, columns: [], temporal: false };
  if (result.format?.toUpperCase() !== 'CSV') return result;

  const resolve = (value: unknown, scope: Json, localGraph: Json = graph, depth = 0): unknown => {
    if (depth > 40) return undefined;
    if (Array.isArray(value)) return value.map(v => resolve(v, scope, localGraph, depth + 1));
    if (value === null || typeof value !== 'object') return value;
    const ref = object(value);
    if (typeof ref.from_parameter === 'string') return scope[ref.from_parameter];
    if (typeof ref.from_node !== 'string') return undefined;
    const node = object(localGraph[ref.from_node]);
    const args = object(node.arguments);
    if (node.process_id === 'text_concat') {
      const values = resolve(args.data, scope, localGraph, depth + 1);
      return Array.isArray(values) && values.every(v => typeof v === 'string' || typeof v === 'number')
        ? values.join(typeof args.separator === 'string' ? args.separator : '') : undefined;
    }
    if (node.process_id === 'array_apply') {
      const values = resolve(args.data, scope, localGraph, depth + 1);
      const callback = object(object(args.process).process_graph);
      const end = Object.keys(callback).find(key => object(callback[key]).result === true);
      if (!Array.isArray(values) || !end || values.length > 512) return undefined;
      return values.map((x, index) => resolve({ from_node: end }, { ...scope, x, index }, callback, depth + 1));
    }
    return undefined;
  };
  const labelled = new Set<string>();
  const outputLabels = (value: unknown, depth = 0): string[] => {
    if (depth > 80) return [];
    if (Array.isArray(value)) return value.flatMap(v => outputLabels(v, depth + 1));
    const ref = object(value);
    if (typeof ref.from_node === 'string') {
      if (labelled.has(ref.from_node)) return [];
      labelled.add(ref.from_node);
      const node = object(graph[ref.from_node]);
      const args = object(node.arguments);
      if (node.process_id === 'rename_labels' && args.dimension === 'bands') {
        // A complete rename supersedes upstream labels. Partial renames need a real sample.
        return args.source === undefined ? strings(resolve(args.target, parameters)) : [];
      }
      return outputLabels(args, depth + 1);
    }
    return Object.entries(ref).flatMap(([key, child]) => key === 'process_graph' ? [] : outputLabels(child, depth + 1));
  };
  const labels = roots.flatMap(key => outputLabels({ from_node: key }));
  result.temporal = nodes.some(n => n.process_id === 'aggregate_temporal_period');
  // CSV index/date names depend on the backend. A temporal suggestion is explicitly an estimate.
  result.columns = [...new Set([...(result.temporal && labels.length ? ['date'] : []), ...labels])];
  result.defaultX = result.temporal && labels.length ? 'date' : undefined;
  return result;
}

/** Values are synthetic; only recognised column names derive from the definition. */
export function algorithmSampleData(inspection: AlgorithmInspection): ParsedCSVData {
  const { columns, temporal } = inspection;
  return {
    columns,
    data: columns.length ? Array.from({ length: temporal ? 12 : 4 }, (_, row) => Object.fromEntries(columns.map((column, index) => [column,
      column === 'date' && temporal ? `2026-${String(row + 1).padStart(2, '0')}-01` : Number((10 + index * 2 + row + Math.sin(row + index) * 3).toFixed(3)),
    ]))) : [],
  };
}

const cache = new Map<string, unknown>();
async function fetchDefinition(url: string): Promise<unknown> {
  if (cache.has(url)) return cache.get(url);
  const parsed = new URL(url);
  if (!['https:', 'http:'].includes(parsed.protocol)) throw new Error('Definition URL must use HTTP or HTTPS.');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`Could not load algorithm definition (${response.status}).`);
    const json: unknown = await response.json();
    cache.set(url, json);
    return json;
  } finally { clearTimeout(timer); }
}

export async function loadAlgorithmDefinition(context: AlgorithmChartContext, customUrl?: string): Promise<unknown> {
  if (customUrl?.trim()) return fetchDefinition(customUrl.trim());
  const { serviceId, serviceProvider } = context;
  if (!serviceId || !serviceProvider) throw new Error('Set the algorithm ID and provider, or supply a definition URL.');
  const base = `https://raw.githubusercontent.com/ESA-APEx/apex_algorithms/main/algorithm_catalog/${encodeURIComponent(serviceProvider)}/${encodeURIComponent(serviceId)}`;
  const recordUrl = `${base}/records/${encodeURIComponent(serviceId)}.json`;
  const entry = getCachedEntries()?.find(e => e.provider === serviceProvider && (e.algorithmId === serviceId || e.record.id === serviceId));
  let record: unknown = entry?.record;
  if (!record) {
    try { record = await fetchDefinition(recordUrl); } catch { /* Conventional UDP URL below is the fallback. */ }
  }
  const links = object(record).links;
  const application = Array.isArray(links) ? links.map(object).find(l => l.rel === 'application' && typeof l.href === 'string') : undefined;
  const url = typeof application?.href === 'string' ? new URL(application.href, recordUrl).href : `${base}/openeo_udp/${encodeURIComponent(serviceId)}.json`;
  return fetchDefinition(url);
}
