import { createContext, useContext } from 'react';
import type { ChartDisplayType } from '@/utils/charts/chartTypeRecipes';

interface ChartTypeChoice {
  /** Type picked on page 1 of the chart editor modal; null until picked. */
  chosenType: ChartDisplayType | null;
  /** Lets the editor report the type of a chart opened for editing. */
  setChosenType: (type: ChartDisplayType) => void;
}

export const ChartTypeChoiceContext = createContext<ChartTypeChoice | null>(null);

export function useChartTypeChoice(): ChartTypeChoice | null {
  return useContext(ChartTypeChoiceContext);
}
