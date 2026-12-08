import { INDEX_RECIPES, resolveIndexBands } from '@/utils/rgbComposite/indices';
import type { ExpressionPreset } from './expression';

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
      expression: bands ? `([band_${bands[0]}] - [band_${bands[1]}]) / ([band_${bands[0]}] + [band_${bands[1]}])` : '',
    };
  });
}
