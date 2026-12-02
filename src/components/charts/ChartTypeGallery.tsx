import React, { useState } from 'react';
import { FileSpreadsheet, Activity, TrendingUp, ListTree, Globe, Database, Cpu, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  CHART_SOURCE_RECIPES,
  CSV_ORIGIN_RECIPES,
  cardForSource,
  type ChartSourceCard,
  type ChartSourceKind,
  type CsvOrigin,
} from '@/utils/charts/chartTypeRecipes';

const CARD_ICONS: Record<ChartSourceCard, React.ComponentType<{ className?: string }>> = {
  csv: FileSpreadsheet,
  pixelValues: Activity,
  pixelTimeSeries: TrendingUp,
  fieldValues: ListTree,
};
const ORIGIN_ICONS: Record<CsvOrigin, React.ComponentType<{ className?: string }>> = {
  direct: Globe,
  service: Database,
  algorithmOutput: Cpu,
};

const cardClass =
  'h-auto min-h-24 w-full items-start justify-start gap-3 rounded-md border bg-card p-3 text-left font-normal whitespace-normal transition-colors hover:border-primary hover:bg-accent';

interface Card { id: string; label: string; description: string; available: boolean; Icon: React.ComponentType<{ className?: string }>; selected: boolean; onClick: () => void }

function CardGrid({ cards }: { cards: Card[] }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {cards.map((c) => (
        <Button
          key={c.id}
          type="button"
          variant="outline"
          disabled={!c.available}
          aria-label={c.label}
          className={cn(cardClass, c.selected && 'border-primary', !c.available && 'opacity-50 cursor-not-allowed')}
          onClick={() => c.available && c.onClick()}
        >
          <c.Icon className="h-5 w-5 mt-0.5 shrink-0 text-primary" />
          <div className="min-w-0 space-y-1">
            <div className="text-sm font-medium">
              {c.label}
              {!c.available && <span className="ml-2 text-xs font-normal text-muted-foreground">Coming soon</span>}
            </div>
            <div className="text-xs text-muted-foreground">{c.description}</div>
          </div>
        </Button>
      ))}
    </div>
  );
}

interface ChartTypeGalleryProps {
  current?: ChartSourceKind | null;
  onPick: (source: ChartSourceKind) => void;
}

/** Page 1 of the chart editor: data source cards; CSV then asks where the file comes from. */
export function ChartTypeGallery({ current, onPick }: ChartTypeGalleryProps) {
  const [csvStep, setCsvStep] = useState(false);

  if (csvStep) {
    return (
      <div className="space-y-3">
        <Button type="button" variant="ghost" size="sm" className="-ml-2 h-7 px-2 text-muted-foreground" onClick={() => setCsvStep(false)}>
          <ArrowLeft className="h-3.5 w-3.5 mr-1" /> All data sources
        </Button>
        <p className="text-sm text-muted-foreground">Where does the CSV come from?</p>
        <CardGrid
          cards={CSV_ORIGIN_RECIPES.map((o) => ({
            ...o,
            Icon: ORIGIN_ICONS[o.id],
            selected: current === o.id,
            onClick: () => onPick(o.id as ChartSourceKind),
          }))}
        />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Choose where the chart's data comes from. You pick the chart style (line, area, bar…) on the next page.</p>
      <CardGrid
        cards={CHART_SOURCE_RECIPES.map((r) => ({
          ...r,
          Icon: CARD_ICONS[r.id],
          selected: !!current && cardForSource(current) === r.id,
          onClick: () => (r.id === 'csv' ? setCsvStep(true) : onPick(r.id as ChartSourceKind)),
        }))}
      />
    </div>
  );
}
