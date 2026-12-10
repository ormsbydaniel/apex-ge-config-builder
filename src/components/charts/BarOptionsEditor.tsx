import React from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import type { ChartConfig } from '@/types/chart';
import { isSortedByLargest, setSortByLargest } from '@/utils/charts/barSort';
import {
  getBarLabelContent,
  getBarLabelPosition,
  getBarLabelsEnabled,
  getCategoryAxisLabelsVisible,
  setBarLabels,
  setCategoryAxisLabelsVisible,
  type BarLabelContent,
  type BarLabelPosition,
} from '@/utils/charts/barStyle';

interface BarOptionsEditorProps {
  config: ChartConfig;
  onChange: (config: ChartConfig) => void;
}

/** Ordering and data labels shared by every bar series, regardless of its data source. */
export function BarOptionsEditor({ config, onChange }: BarOptionsEditorProps) {
  const trace = config.traces?.find(item => item.type === 'bar');
  const labelsEnabled = getBarLabelsEnabled(trace);
  const row = 'flex items-center justify-between gap-3';

  return (
    <section className="space-y-2 rounded-md border p-3" aria-label="Bar options">
      <h4 className="text-sm font-medium">Bar options</h4>
      <div className={row}>
        <Label htmlFor="bar-sort-largest" className="text-xs">Sort by largest</Label>
        <Switch
          id="bar-sort-largest"
          checked={isSortedByLargest(config)}
          onCheckedChange={on => onChange(setSortByLargest(config, on))}
        />
      </div>
      <div className={row}>
        <Label htmlFor="bar-show-labels" className="text-xs">Show data labels</Label>
        <Switch
          id="bar-show-labels"
          checked={labelsEnabled}
          onCheckedChange={enabled => onChange(setBarLabels(config, { enabled }))}
        />
      </div>
      {labelsEnabled && (
        <>
          <div className={row}>
            <Label className="text-xs">Label text</Label>
            <Select
              value={getBarLabelContent(trace)}
              onValueChange={content => onChange(setBarLabels(config, { content: content as BarLabelContent }))}
            >
              <SelectTrigger className="h-8 w-40 text-xs" aria-label="Label text"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="value">Value</SelectItem>
                <SelectItem value="value-percent">Value (%)</SelectItem>
                <SelectItem value="category">Category</SelectItem>
                <SelectItem value="category-value">Category + Value</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className={row}>
            <Label htmlFor="bar-show-category-axis-labels" className="text-xs">Show category axis labels</Label>
            <Switch
              id="bar-show-category-axis-labels"
              checked={getCategoryAxisLabelsVisible(config)}
              onCheckedChange={visible => onChange(setCategoryAxisLabelsVisible(config, visible))}
            />
          </div>
          <div className={row}>
            <Label className="text-xs" title="Auto chooses inside or outside depending on the available space.">Label position</Label>
            <Select
              value={getBarLabelPosition(trace)}
              onValueChange={position => onChange(setBarLabels(config, { position: position as BarLabelPosition }))}
            >
              <SelectTrigger className="h-8 w-40 text-xs" aria-label="Bar label position"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="outside">Outside bars</SelectItem>
                <SelectItem value="inside">Inside bars</SelectItem>
                <SelectItem value="auto">Auto</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </>
      )}
    </section>
  );
}
