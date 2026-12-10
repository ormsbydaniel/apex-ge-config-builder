import type { ChartConfig, ChartTrace } from '@/types/chart';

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

/** Apply the same native Plotly data-label settings to every bar series. */
export function setBarLabels(config: ChartConfig, updates: BarLabelUpdates): ChartConfig {
  const first = config.traces?.find(trace => trace.type === 'bar');
  const enabled = updates.enabled ?? getBarLabelsEnabled(first);
  const content = updates.content ?? getBarLabelContent(first);
  const position = updates.position ?? getBarLabelPosition(first);

  return {
    ...config,
    traces: (config.traces || []).map(trace => {
      if (trace.type !== 'bar') return trace;
      const next = { ...trace };
      delete next.textposition;
      delete next.texttemplate;
      if (enabled) {
        next.textposition = position;
        next.texttemplate = BAR_LABEL_TEMPLATES[content];
      }
      return next;
    }),
  };
}
