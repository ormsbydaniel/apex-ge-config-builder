import { createContext, useContext } from 'react';
import type { ChartSourceKind } from '@/utils/charts/chartTypeRecipes';

interface ChartSourceChoice {
  /** Data source picked on page 1 of the chart editor modal; null until picked. */
  chosenSource: ChartSourceKind | null;
  /** Lets the editor report the source of a chart opened for editing. */
  setChosenSource: (source: ChartSourceKind) => void;
}

export const ChartSourceChoiceContext = createContext<ChartSourceChoice | null>(null);

export function useChartSourceChoice(): ChartSourceChoice | null {
  return useContext(ChartSourceChoiceContext);
}
