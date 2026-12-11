import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { FieldValuesDiagram } from './FieldValuesDiagram';
import { PixelValuesDiagram } from './PixelValuesDiagram';
import { CsvDiagram } from './CsvDiagram';
import { PixelTimeSeriesDiagram } from './PixelTimeSeriesDiagram';
import { getChartRecipe, TIME_SERIES_UNAVAILABLE, type ChartRecipeId } from './chartRecipes';

/** Placeholder diagram: dashed frame, one box per flow step, arrows between. */
export const RecipeDiagramPlaceholder: React.FC<{ steps: string[]; label: string }> = ({ steps, label }) => {
  const w = 360, h = 200, boxW = 96, boxH = 44;
  const gap = (w - 24 - steps.length * boxW) / Math.max(steps.length - 1, 1);
  const y = (h - boxH) / 2;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto text-primary" role="img" aria-label={label}>
      <rect x="2" y="2" width={w - 4} height={h - 4} rx="10" fill="none" stroke="hsl(var(--border))" strokeDasharray="6 4" />
      {steps.map((s, i) => {
        const x = 12 + i * (boxW + gap);
        return (
          <g key={s}>
            <rect x={x} y={y} width={boxW} height={boxH} rx="8" fill="hsl(var(--primary) / 0.08)" stroke="currentColor" />
            <text x={x + boxW / 2} y={y + boxH / 2 + 4} textAnchor="middle" fontSize="11" fill="hsl(var(--foreground))">{s}</text>
            {i < steps.length - 1 && (
              <path d={`M${x + boxW + 4} ${h / 2} h${gap - 10} m-6 -5 l6 5 l-6 5`} fill="none" stroke="currentColor" />
            )}
          </g>
        );
      })}
      <text x={w / 2} y={h - 14} textAnchor="middle" fontSize="10" fill="hsl(var(--muted-foreground))">Diagram coming soon</text>
    </svg>
  );
};

/** Draws the diagram for a recipe. Real diagrams will replace the placeholder here. */
export const RecipeDiagram: React.FC<{ id: ChartRecipeId }> = ({ id }) => {
  if (id === 'csv') return <CsvDiagram />;
  if (id === 'fieldValues') return <FieldValuesDiagram />;
  if (id === 'pixelValues') return <PixelValuesDiagram />;
  if (id === 'pixelTimeSeries') return <PixelTimeSeriesDiagram />;
  const r = getChartRecipe(id);
  return <RecipeDiagramPlaceholder steps={r.flow} label={`${r.title}: ${r.flow.join(' to ')}`} />;
};

export const ChartRecipeGuide: React.FC<{ id: ChartRecipeId; unavailable?: boolean }> = ({ id, unavailable }) => {
  const r = getChartRecipe(id);
  return (
    <section aria-label={`${r.title} guidance`} className="grid md:grid-cols-2 gap-6 rounded-lg border bg-muted/30 p-4">
      <div className="flex items-center"><RecipeDiagram id={id} /></div>
      <div className="space-y-3 text-sm">
        <div className="flex flex-wrap gap-1">
          {r.chartTypes.map((t) => <span key={t} className="rounded border px-1.5 py-0.5 text-xs">{t}</span>)}
        </div>
        {unavailable && (
          <div role="alert" className="flex gap-2 rounded-md border border-amber-300 bg-amber-50 p-2 text-amber-900">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />{TIME_SERIES_UNAVAILABLE}
          </div>
        )}
        <div><div className="font-medium">How it works</div><p className="text-muted-foreground">{r.howItWorks}</p></div>
        <div>
          <div className="font-medium">Data sources</div>
          <ul className="list-disc pl-5 text-muted-foreground">
            {r.dataOrigins.map((o) => <li key={o.label}><span className="text-foreground">{o.label}</span> — {o.detail}</li>)}
          </ul>
        </div>
        {r.requirements && (
          <div><div className="font-medium">Layer requirements</div><p className="text-muted-foreground">{r.requirements}</p></div>
        )}
      </div>
    </section>
  );
};
