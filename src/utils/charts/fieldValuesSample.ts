/**
 * Samples real features for the Field Values chart preview.
 * Samples stay in memory only and never reach the saved chart.
 */
import { deserialize } from 'flatgeobuf/geojson';

export const FIELD_SAMPLE_LIMIT = 50;
const MAX_BYTES = 64 * 1024 * 1024;

export interface SampleFeature { id?: string | number; properties: Record<string, unknown> }
export interface FeatureSample { features: SampleFeature[]; truncated: boolean }

const toNumber = (v: unknown): number | null => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string' && v.trim() !== '') { const n = Number(v); return Number.isFinite(n) ? n : null; }
  return null;
};

/** Numeric values for the fields on one feature; missing or non-numeric count as 0. */
export function featureValues(feature: SampleFeature | undefined, fields: string[]): { values: number[]; missing: number } {
  let missing = 0;
  const values = fields.map(f => {
    const n = toNumber(feature?.properties?.[f]);
    if (n === null) { missing++; return 0; }
    return n;
  });
  return { values, missing };
}

const NAME_KEYS = ['name', 'title', 'label'];

/** Display label: a name-like property, else the feature id, else "Feature N". */
export function featureLabel(feature: SampleFeature | undefined, index: number): string {
  const props = feature?.properties || {};
  const key = Object.keys(props).find(k => NAME_KEYS.includes(k.toLowerCase()) && props[k] != null && props[k] !== '');
  if (key) return String(props[key]);
  if (feature?.id != null && feature.id !== '') return String(feature.id);
  return `Feature ${index + 1}`;
}

const norm = (raw: any): SampleFeature => ({ id: raw?.id, properties: (raw?.properties ?? {}) as Record<string, unknown> });

export async function loadSampleFeatures(url: string, format: string, signal?: AbortSignal, limit = FIELD_SAMPLE_LIMIT): Promise<FeatureSample> {
  const fmt = format.toLowerCase();
  if (fmt === 'flatgeobuf' || fmt === 'fgb') {
    const controller = new AbortController();
    signal?.addEventListener('abort', () => controller.abort());
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok || !res.body) throw new Error(`Failed to fetch FlatGeoBuf: ${res.status}`);
    let read = 0;
    const capped = res.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, ctrl) { read += chunk.byteLength; if (read > MAX_BYTES) { ctrl.terminate(); return; } ctrl.enqueue(chunk); },
    }));
    const features: SampleFeature[] = [];
    let truncated = false;
    try {
      for await (const f of deserialize(capped as unknown as Uint8Array) as AsyncIterable<any>) {
        if (features.length >= limit) { truncated = true; break; }
        features.push(norm(f));
      }
    } catch (e) {
      if (!features.length) throw e;
    } finally { controller.abort(); }
    return { features, truncated };
  }
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Failed to fetch GeoJSON: ${res.status}`);
  const data = await res.json();
  const all: any[] = data?.type === 'FeatureCollection' && Array.isArray(data.features) ? data.features : data?.type === 'Feature' ? [data] : [];
  return { features: all.slice(0, limit).map(norm), truncated: all.length > limit };
}
