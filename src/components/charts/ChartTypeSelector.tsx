import React from 'react';
import { ChartConfig } from '@/types/chart';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { LineChart, AreaChart, BarChart3, PieChart } from 'lucide-react';
import { hexToRgba, extractHexColor } from '@/utils/colorPalettes';

type ChartDisplayType = 'line' | 'area' | 'bar' | 'bar-horizontal' | 'histogram' | 'pie';

interface ChartTypeSelectorProps {
  config: ChartConfig;
  onChange: (config: ChartConfig) => void;
  /** When true, only Pie is selectable; all other types render as greyed out. */
  restrictToPie?: boolean;
}

export function ChartTypeSelector({ config, onChange, restrictToPie = false }: ChartTypeSelectorProps) {
  const currentType = restrictToPie ? 'pie' : getDisplayType(config);

  const handleTypeChange = (newType: ChartDisplayType) => {
    if (!newType || newType === currentType) return;
    if (restrictToPie && newType !== 'pie') return;

    const updatedConfig = convertChartType(config, newType);
    onChange(updatedConfig);
  };

  const disabledTip = restrictToPie ? 'Available in a future release for Field Values' : null;
  const disabledClass = 'inline-flex items-center justify-center rounded-md px-3 h-9 opacity-50 cursor-not-allowed';

  return (
    <TooltipProvider>
      <ToggleGroup
        type="single"
        value={currentType}
        onValueChange={(value) => value && handleTypeChange(value as ChartDisplayType)}
        className="justify-start"
      >
        {restrictToPie ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <div className={disabledClass}><LineChart className="h-4 w-4 text-muted-foreground" /></div>
            </TooltipTrigger>
            <TooltipContent>{disabledTip}</TooltipContent>
          </Tooltip>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <ToggleGroupItem value="line" aria-label="Line Chart">
                <LineChart className="h-4 w-4" />
              </ToggleGroupItem>
            </TooltipTrigger>
            <TooltipContent>Line Chart</TooltipContent>
          </Tooltip>
        )}

        {restrictToPie ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <div className={disabledClass}><AreaChart className="h-4 w-4 text-muted-foreground" /></div>
            </TooltipTrigger>
            <TooltipContent>{disabledTip}</TooltipContent>
          </Tooltip>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <ToggleGroupItem value="area" aria-label="Area Chart">
                <AreaChart className="h-4 w-4" />
              </ToggleGroupItem>
            </TooltipTrigger>
            <TooltipContent>Area Chart</TooltipContent>
          </Tooltip>
        )}

        {restrictToPie ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <div className={disabledClass}><BarChart3 className="h-4 w-4 text-muted-foreground" /></div>
            </TooltipTrigger>
            <TooltipContent>{disabledTip}</TooltipContent>
          </Tooltip>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <ToggleGroupItem value="bar" aria-label="Vertical Bar Chart">
                <BarChart3 className="h-4 w-4" />
              </ToggleGroupItem>
            </TooltipTrigger>
            <TooltipContent>Bar Chart (vertical)</TooltipContent>
          </Tooltip>
        )}

        {restrictToPie ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <div className={disabledClass}>
                <BarChart3 className="h-4 w-4 rotate-90 text-muted-foreground" />
              </div>
            </TooltipTrigger>
            <TooltipContent>{disabledTip}</TooltipContent>
          </Tooltip>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <ToggleGroupItem value="bar-horizontal" aria-label="Horizontal Bar Chart">
                <BarChart3 className="h-4 w-4 rotate-90" />
              </ToggleGroupItem>
            </TooltipTrigger>
            <TooltipContent>Bar Chart (horizontal)</TooltipContent>
          </Tooltip>
        )}

        {restrictToPie ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <ToggleGroupItem value="pie" aria-label="Pie Chart">
                <PieChart className="h-4 w-4" />
              </ToggleGroupItem>
            </TooltipTrigger>
            <TooltipContent>Pie Chart</TooltipContent>
          </Tooltip>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <div className={disabledClass}>
                <PieChart className="h-4 w-4 text-muted-foreground" />
              </div>
            </TooltipTrigger>
            <TooltipContent>Donut chart available in future release</TooltipContent>
          </Tooltip>
        )}
      </ToggleGroup>
    </TooltipProvider>
  );
}

function getDisplayType(config: ChartConfig): ChartDisplayType {
  if (config.chartType === 'pie') return 'pie';

  const firstTrace = config.traces?.[0];
  if (!firstTrace) return 'line';

  if (firstTrace.type === 'bar') {
    return firstTrace.bar?.orientation === 'h' ? 'bar-horizontal' : 'bar';
  }
  if (firstTrace.type === 'histogram') return 'histogram';
  if (firstTrace.fill && firstTrace.fill !== 'none') return 'area';

  return 'line';
}

function convertChartType(config: ChartConfig, newType: ChartDisplayType): ChartConfig {
  const updatedConfig = { ...config };

  // Converting to pie
  if (newType === 'pie') {
    updatedConfig.chartType = 'pie';
    updatedConfig.pie = {
      labels: (typeof config.x === 'string' ? config.x : '') || '',
      values: config.traces?.[0]?.y || '',
      hole: 0,
      textinfo: 'percent',
    };
    return updatedConfig;
  }

  // Converting from pie to XY
  if (config.chartType === 'pie') {
    updatedConfig.chartType = 'xy';
    updatedConfig.x = config.pie?.labels || '';
    updatedConfig.traces = [{
      y: config.pie?.values || '',
      name: 'Series 1',
      type: 'scatter',
      mode: 'lines',
      line: { color: '#2563eb', width: 2 },
    }];
    delete updatedConfig.pie;
  }

  // Update traces based on new type
  const traces = (updatedConfig.traces || []).map((trace) => {
    const updatedTrace = { ...trace };
    const lineColor = extractHexColor(trace.line?.color, '#2563eb');

    switch (newType) {
      case 'line':
        updatedTrace.type = 'scatter';
        updatedTrace.mode = 'lines';
        updatedTrace.fill = 'none';
        delete updatedTrace.fillcolor;
        break;

      case 'area':
        updatedTrace.type = 'scatter';
        updatedTrace.mode = 'lines';
        updatedTrace.fill = 'tozeroy';
        updatedTrace.fillcolor = hexToRgba(lineColor, 0.3);
        break;

      case 'bar':
      case 'bar-horizontal':
        updatedTrace.type = 'bar';
        updatedTrace.marker = {
          ...updatedTrace.marker,
          color: extractHexColor(updatedTrace.marker?.color || trace.line?.color, '#2563eb'),
          opacity: updatedTrace.marker?.opacity ?? 1,
        };
        updatedTrace.bar = {
          ...updatedTrace.bar,
          orientation: newType === 'bar-horizontal' ? 'h' : 'v',
        };
        delete updatedTrace.mode;
        delete updatedTrace.fill;
        delete updatedTrace.fillcolor;
        break;

      case 'histogram':
        updatedTrace.type = 'histogram';
        delete updatedTrace.mode;
        delete updatedTrace.fill;
        delete updatedTrace.fillcolor;
        break;
    }

    return updatedTrace;
  });

  // For histogram, keep only the first trace
  if (newType === 'histogram' && traces.length > 1) {
    updatedConfig.traces = [traces[0]];
  } else {
    updatedConfig.traces = traces;
  }

  // Set barmode for bar charts
  if (newType === 'bar' || newType === 'bar-horizontal') {
    updatedConfig.layout = {
      ...updatedConfig.layout,
      barmode: updatedConfig.layout?.barmode || 'group',
    };
  }

  return updatedConfig;
}
