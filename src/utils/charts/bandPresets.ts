import { INDEX_RECIPES, resolveIndexBands } from '@/utils/rgbComposite/indices';
import { formatColumnReference, type ExpressionPreset } from './expression';

/** Name used for band N in formulas: its saved band name, else `band_N`. */
export function bandExpressionName(n: number, bandNames: string[] = []): string {
  return bandNames[n - 1]?.trim() || `band_${n}`;
}

/** Bracketed reference for band N, e.g. `[B08]` or `[band_8]`. */
export function bandExpressionRef(n: number, bandNames: string[] = []): string {
  return formatColumnReference(bandExpressionName(n, bandNames));
}

/**
 * Normalised-difference presets for pixel time series, reusing the map's
 * spectral-index recipes so band roles resolve identically (labels, then band count).
 */
export function timeSeriesIndexPresets(bandCount: number, bandLabels?: string[]): (ExpressionPreset & { available: boolean })[] {
  return INDEX_RECIPES.filter(r => r.roles).map(r => {
    const bands = resolveIndexBands(r.id, bandCount, bandLabels);
    return {
      label: r.name,
      name: r.name,
      hint: r.formula,
      available: !!bands,
      expression: bands
        ? (() => { const a = bandExpressionRef(bands[0], bandLabels), b = bandExpressionRef(bands[1], bandLabels); return `(${a} - ${b}) / (${a} + ${b})`; })()
        : '',
    };
  });
}
