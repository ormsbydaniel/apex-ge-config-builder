import { describe, expect, it } from 'vitest';
import type { ChartConfig } from '@/types/chart';
import {
  BAR_LABEL_TEMPLATES,
  getBarLabelContent,
  getBarLabelPosition,
  getBarLabelsEnabled,
  getCategoryAxisLabelsVisible,
  carryCategoryAxisLabels,
  setBarLabels,
  setCategoryAxisLabelsVisible,
  type BarLabelContent,
} from '../barStyle';

const config: ChartConfig = {
  chartType: 'xy',
  traces: [
    { y: 'one', type: 'bar', marker: { color: '#111111' } },
    { y: 'two', type: 'bar', bar: { orientation: 'h' } },
  ],
};

describe('bar data labels', () => {
  it('enables value labels outside every bar series by default', () => {
    const next = setBarLabels(config, { enabled: true });
    for (const trace of next.traces || []) {
      expect(trace.textposition).toBe('outside');
      expect(trace.texttemplate).toBe('%{value}');
    }
    expect(next.traces?.[0].marker?.color).toBe('#111111');
  });

  it.each(Object.entries(BAR_LABEL_TEMPLATES) as [BarLabelContent, string][])(
    'saves the %s label text choice',
    (content, template) => {
      const enabled = setBarLabels(config, { enabled: true });
      const next = setBarLabels(enabled, { content });
      expect(next.traces?.[0].texttemplate).toBe(template);
      expect(getBarLabelContent(next.traces?.[0])).toBe(content);
    },
  );

  it('supports inside and automatic label positioning', () => {
    const enabled = setBarLabels(config, { enabled: true });
    const inside = setBarLabels(enabled, { position: 'inside' });
    expect(getBarLabelPosition(inside.traces?.[0])).toBe('inside');
    const automatic = setBarLabels(inside, { position: 'auto' });
    expect(automatic.traces?.[0].textposition).toBe('auto');
    expect(getBarLabelsEnabled(automatic.traces?.[0])).toBe(true);
  });

  it('removes both label settings when labels are switched off', () => {
    const enabled = setBarLabels(config, { enabled: true, content: 'category-value', position: 'inside' });
    const disabled = setBarLabels(enabled, { enabled: false });
    for (const trace of disabled.traces || []) {
      expect(trace.textposition).toBeUndefined();
      expect(trace.texttemplate).toBeUndefined();
    }
    expect(getBarLabelsEnabled(disabled.traces?.[0])).toBe(false);
  });
});

describe('category axis labels', () => {
  const vertical: ChartConfig = {
    chartType: 'xy',
    traces: [{ y: 'value', type: 'bar', bar: { orientation: 'v' } }],
  };

  it.each(['category', 'category-value'] as BarLabelContent[])(
    'hides duplicate X-axis labels for %s data labels',
    content => {
      const next = setBarLabels(vertical, { enabled: true, content });
      expect(next.layout?.xaxis?.showticklabels).toBe(false);
      expect(next.layout?.yaxis?.showticklabels).toBeUndefined();
      expect(getCategoryAxisLabelsVisible(next)).toBe(false);
    },
  );

  it.each(['value', 'value-percent'] as BarLabelContent[])(
    'keeps X-axis labels for %s data labels',
    content => {
      const next = setBarLabels(vertical, { enabled: true, content });
      expect(next.layout?.xaxis?.showticklabels).toBeUndefined();
      expect(getCategoryAxisLabelsVisible(next)).toBe(true);
    },
  );

  it('restores category-axis labels when data labels are switched off', () => {
    const labelled = setBarLabels(vertical, { enabled: true, content: 'category' });
    const disabled = setBarLabels(labelled, { enabled: false });
    expect(disabled.layout?.xaxis).toBeUndefined();
    expect(getCategoryAxisLabelsVisible(disabled)).toBe(true);
  });

  it('allows the automatic visibility to be overridden in either direction', () => {
    const labelled = setBarLabels(vertical, { enabled: true, content: 'category-value' });
    const shown = setCategoryAxisLabelsVisible(labelled, true);
    expect(shown.layout?.xaxis).toBeUndefined();

    const valueLabels = setBarLabels(vertical, { enabled: true, content: 'value' });
    const hidden = setCategoryAxisLabelsVisible(valueLabels, false);
    expect(hidden.layout?.xaxis?.showticklabels).toBe(false);
  });

  it('moves the override from X to Y when the category axis changes', () => {
    const verticalHidden = setCategoryAxisLabelsVisible(vertical, false);
    const horizontal: ChartConfig = {
      ...verticalHidden,
      traces: [{ y: 'value', type: 'bar', bar: { orientation: 'h' } }],
    };
    const carried = carryCategoryAxisLabels(verticalHidden, horizontal);
    expect(carried.layout?.xaxis).toBeUndefined();
    expect(carried.layout?.yaxis?.showticklabels).toBe(false);
  });
});
