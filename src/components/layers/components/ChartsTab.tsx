import { DataSource, Service } from '@/types/config';
import { ChartConfig } from '@/types/chart';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, BarChart3, Edit, Copy } from 'lucide-react';
import LayerMoveControls from './LayerMoveControls';
import { chartTypeLabel } from '@/utils/charts/chartListItem';

interface ChartsTabProps {
  source: DataSource;
  sourceLabel?: string;
  services: Service[];
  layerIndex: number;
  onAdd: (layerIndex: number) => void;
  onRemove: (layerIndex: number, chartIndex: number) => void;
  onDuplicate?: (layerIndex: number, chartIndex: number) => void;
  /** Moves a chart to a new position; when absent the list has no move controls. */
  onMove?: (layerIndex: number, fromIndex: number, toIndex: number) => void;
  onUpdate?: (layerIndex: number, chartIndex: number, chart: ChartConfig) => void;
  onStartChartForm?: (layerIndex: number) => void;
  onEditChartSource?: (layerIndex: number, chartIndex: number) => void;
}

export function ChartsTab({
  source,
  sourceLabel,
  services,
  layerIndex,
  onAdd,
  onRemove,
  onDuplicate,
  onMove,
  onUpdate,
  onStartChartForm,
  onEditChartSource
}: ChartsTabProps) {
  const charts = source.charts || [];
  const hasCharts = charts.length > 0;

  const handleAddClick = () => {
    if (onStartChartForm) {
      onStartChartForm(layerIndex);
    } else {
      onAdd(layerIndex);
    }
  };

  const handleEditClick = (chartIndex: number) => {
    if (onEditChartSource) {
      onEditChartSource(layerIndex, chartIndex);
    }
  };

  return (
    <div className="space-y-4">
      {hasCharts ? (
        <div className="space-y-2">
          {charts.map((chart, index) => (
            <div
              key={index}
              className="flex items-center justify-between p-3 rounded-lg border border-border bg-card hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">
                    {chart.title || `Chart ${index + 1}`}
                  </p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    <Badge variant="outline">{chartTypeLabel(chart)}</Badge>
                    {chart.chartType !== 'pie' && <Badge variant="outline">{chart.traces?.length || 0} series</Badge>}
                    {chart.traces?.some(trace => trace.filter) && <Badge variant="outline">Filtered</Badge>}
                  </div>
                  {chart.sources && chart.sources.length > 0 && (
                    <p className="text-xs text-muted-foreground truncate max-w-[300px]">
                      {sourceLabel || chart.sources[0].url || 'No URL configured'}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleEditClick(index)}
                >
                  <Edit className="h-4 w-4 mr-1" />
                  Edit
                </Button>
                {onDuplicate && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onDuplicate(layerIndex, index)}
                    className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                    title="Duplicate chart"
                    aria-label={`Duplicate ${chart.title || `Chart ${index + 1}`}`}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onRemove(layerIndex, index)}
                  aria-label={`Delete ${chart.title || `Chart ${index + 1}`}`}
                  title="Delete chart"
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
                {onMove && charts.length > 1 && (
                  <>
                    <div className="h-6 w-px bg-border mx-1" />
                    <LayerMoveControls
                      onMoveUp={() => onMove(layerIndex, index, index - 1)}
                      onMoveDown={() => onMove(layerIndex, index, index + 1)}
                      onMoveToTop={() => onMove(layerIndex, index, 0)}
                      onMoveToBottom={() => onMove(layerIndex, index, charts.length - 1)}
                      canMoveUp={index > 0}
                      canMoveDown={index < charts.length - 1}
                      canMoveToTop={index > 0}
                      canMoveToBottom={index < charts.length - 1}
                    />
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-border bg-muted/50 p-8 text-center">
          <p className="text-sm text-muted-foreground mb-4">
            No charts configured yet
          </p>
          {!sourceLabel && <p className="text-xs text-muted-foreground mb-4">
            Charts can display data from CSV sources using Plotly
          </p>}
        </div>
      )}

      <div className="flex items-center justify-end pt-2">
        <Button
          variant="outline"
          size="sm"
          onClick={handleAddClick}
          className="gap-2"
        >
          <Plus className="h-4 w-4" />
          Add Chart
        </Button>
      </div>
    </div>
  );
}
