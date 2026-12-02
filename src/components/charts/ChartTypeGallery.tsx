import React from 'react';
import { LineChart, AreaChart, BarChart3, PieChart, Donut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { CHART_TYPE_RECIPES, SOURCE_BADGES, type ChartDisplayType } from '@/utils/charts/chartTypeRecipes';

const ICONS: Record<ChartDisplayType, React.ComponentType<{ className?: string }>> = {
  line: LineChart,
  area: AreaChart,
  bar: BarChart3,
  histogram: BarChart3,
  pie: PieChart,
  donut: Donut,
};

const cardClass =
  'h-auto min-h-24 w-full items-start justify-start gap-3 rounded-md border bg-card p-3 text-left font-normal whitespace-normal transition-colors hover:border-primary hover:bg-accent';

interface ChartTypeGalleryProps {
  current?: ChartDisplayType | null;
  onPick: (type: ChartDisplayType) => void;
}

export function ChartTypeGallery({ current, onPick }: ChartTypeGalleryProps) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Choose a chart type. You can change it later from the editor.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {CHART_TYPE_RECIPES.map((r) => {
          const Icon = ICONS[r.id];
          return (
            <Button
              key={r.id}
              type="button"
              variant="outline"
              disabled={!r.available}
              aria-label={`${r.label} chart`}
              className={cn(cardClass, current === r.id && 'border-primary', !r.available && 'opacity-50 cursor-not-allowed')}
              onClick={() => r.available && onPick(r.id)}
            >
              <Icon className={cn('h-5 w-5 mt-0.5 shrink-0 text-primary', r.id === 'histogram' && 'rotate-90')} />
              <div className="min-w-0 space-y-1.5">
                <div className="text-sm font-medium">
                  {r.label}
                  {!r.available && <span className="ml-2 text-xs font-normal text-muted-foreground">Coming soon</span>}
                </div>
                <div className="text-xs text-muted-foreground">{r.description}</div>
                <div className="flex flex-wrap gap-1">
                  {r.sources.map((s) => (
                    <Badge key={s} variant="secondary" className="text-[10px] font-normal px-1.5 py-0">{SOURCE_BADGES[s]}</Badge>
                  ))}
                </div>
              </div>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
