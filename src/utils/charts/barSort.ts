import type { ChartConfig } from '@/types/chart';

/** Category axis is x (vertical) or y (horizontal, largest at top). Field Values save `orientation`, CSV bars `bar.orientation`. */
const isHorizontal = (c: ChartConfig) => {
  const t = c.traces?.[0] as any;
  return t?.orientation === 'h' || t?.bar?.orientation === 'h';
};

/** True when the chart draws bars (any source), so "Sort by largest" applies. */
export function isBarChart(c: ChartConfig): boolean {
  return (c as any).chartType === 'bar' || (c.traces || []).some((t: any) => t?.type === 'bar');
}

export function isSortedByLargest(c: ChartConfig): boolean {
  const axis = isHorizontal(c) ? c.layout?.yaxis : c.layout?.xaxis;
  return typeof axis?.categoryorder === 'string' && axis.categoryorder.startsWith('total');
}

/** Sets or clears Plotly's categoryorder on the category axis; clears it from the other axis. */
export function setSortByLargest(c: ChartConfig, on: boolean): ChartConfig {
  const h = isHorizontal(c);
  const strip = (a: any) => {
    if (!a) return a;
    const { categoryorder: _c, ...rest } = a;
    return Object.keys(rest).length ? rest : undefined;
  };
  const layout: any = { ...(c.layout || {}) };
  const catKey = h ? 'yaxis' : 'xaxis';
  const otherKey = h ? 'xaxis' : 'yaxis';
  layout[otherKey] = strip(layout[otherKey]);
  layout[catKey] = on
    ? { ...(layout[catKey] || {}), categoryorder: h ? 'total ascending' : 'total descending' }
    : strip(layout[catKey]);
  for (const k of [catKey, otherKey]) if (layout[k] === undefined) delete layout[k];
  return { ...c, layout };
}
