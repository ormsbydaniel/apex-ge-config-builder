import type { ChartAxis, ChartConfig, ChartLayout, ChartTrace } from '@/types/chart';

export type BarLabelContent = 'value' | 'value-percent' | 'category' | 'category-value';
export type BarLabelPosition = 'outside' | 'inside' | 'auto';

export const BAR_LABEL_TEMPLATES: Record<BarLabelContent, string> = {
  value: '%{value}',
  'value-percent': '%{value}%',
  category: '%{label}',
  'category-value': '%{label}: %{value}',
};

export function getBarLabelsEnabled(trace: ChartTrace | undefined): boolean {
  return Boolean(trace?.texttemplate && trace.textposition && trace.textposition !== 'none');
}

export function getBarLabelContent(trace: ChartTrace | undefined): BarLabelContent {
  const match = (Object.entries(BAR_LABEL_TEMPLATES) as [BarLabelContent, string][])
    .find(([, template]) => template === trace?.texttemplate);
  return match?.[0] || 'value';
}

export function getBarLabelPosition(trace: ChartTrace | undefined): BarLabelPosition {
  return trace?.textposition === 'inside' || trace?.textposition === 'auto'
    ? trace.textposition
    : 'outside';
}

interface BarLabelUpdates {
  enabled?: boolean;
  content?: BarLabelContent;
  position?: BarLabelPosition;
}

const hasBars = (config: ChartConfig) => (config.traces || []).some(trace => trace.type === 'bar');
const categoryAxisKey = (config: ChartConfig): 'xaxis' | 'yaxis' => {
  const horizontal = (config.traces || []).some(trace =>
    trace.type === 'bar' && (trace.orientation === 'h' || trace.bar?.orientation === 'h'));
  return horizontal ? 'yaxis' : 'xaxis';
};

function axisWithTickLabels(axis: ChartAxis | undefined, visible: boolean): ChartAxis | undefined {
  const next = { ...(axis || {}) };
  if (visible) delete next.showticklabels;
  else next.showticklabels = false;
  return Object.keys(next).length ? next : undefined;
}

/** Category-axis tick labels default to visible; false is the explicit saved override. */
export function getCategoryAxisLabelsVisible(config: ChartConfig): boolean {
  return config.layout?.[categoryAxisKey(config)]?.showticklabels !== false;
}

/** Show or hide only category tick text, leaving axis titles, gridlines and the value axis untouched. */
export function setCategoryAxisLabelsVisible(config: ChartConfig, visible: boolean): ChartConfig {
  const key = categoryAxisKey(config);
  const layout: ChartLayout = { ...(config.layout || {}) };
  const axis = axisWithTickLabels(layout[key], visible);
  if (axis) layout[key] = axis;
  else delete layout[key];
  return { ...config, layout };
}

/** Move the category-label override when bar orientation swaps the category axis. */
export function carryCategoryAxisLabels(previous: ChartConfig, next: ChartConfig): ChartConfig {
  if (!hasBars(previous) || !hasBars(next)) return next;
  const previousKey = categoryAxisKey(previous);
  if (previousKey === categoryAxisKey(next)) return next;

  const visible = getCategoryAxisLabelsVisible(previous);
  const layout: ChartLayout = { ...(next.layout || {}) };
  const previousAxis = axisWithTickLabels(layout[previousKey], true);
  if (previousAxis) layout[previousKey] = previousAxis;
  else delete layout[previousKey];
  return setCategoryAxisLabelsVisible({ ...next, layout }, visible);
}

/** Apply native Plotly data labels to every bar series and update the default category-axis visibility. */
export function setBarLabels(config: ChartConfig, updates: BarLabelUpdates): ChartConfig {
  const first = config.traces?.find(trace => trace.type === 'bar');
  const enabled = updates.enabled ?? getBarLabelsEnabled(first);
  const content = updates.content ?? getBarLabelContent(first);
  const position = updates.position ?? getBarLabelPosition(first);

  const next: ChartConfig = {
    ...config,
    traces: (config.traces || []).map(trace => {
      if (trace.type !== 'bar') return trace;
      const nextTrace = { ...trace };
      delete nextTrace.textposition;
      delete nextTrace.texttemplate;
      if (enabled) {
        nextTrace.textposition = position;
        nextTrace.texttemplate = BAR_LABEL_TEMPLATES[content];
      }
      return nextTrace;
    }),
  };

  if (updates.enabled !== undefined || updates.content !== undefined) {
    const includesCategory = content === 'category' || content === 'category-value';
    return setCategoryAxisLabelsVisible(next, !enabled || !includesCategory);
  }
  return next;
}
