import { ChartLayout, ChartTrace } from '@/types/chart';

type PlotlySeries = Record<string, any>;
type PlotData = Array<string | number | null | undefined>;

/** Build one CSV, pixel-value, or pixel-time-series trace with identical styling. */
export function buildSeriesTrace(trace: ChartTrace, index: number, xData: PlotData, yData: PlotData): PlotlySeries {
  const horizontalBar = trace.type === 'bar' && trace.bar?.orientation === 'h';
  const plotTrace: PlotlySeries = {
    name: trace.name || trace.y || `Trace ${index + 1}`,
    type: trace.type || 'scatter',
    x: horizontalBar ? yData : xData,
    y: horizontalBar ? xData : yData,
    showlegend: trace.showlegend !== false,
  };

  if (trace.mode) plotTrace.mode = trace.mode;
  if (trace.fill && trace.fill !== 'none') {
    plotTrace.fill = trace.fill;
    if (trace.fillcolor) plotTrace.fillcolor = trace.fillcolor;
  }
  if (trace.line) {
    plotTrace.line = {
      color: trace.line.color,
      width: trace.line.width,
      dash: trace.line.dash,
      shape: trace.line.shape,
    };
  }
  if (trace.marker) {
    plotTrace.marker = {
      size: trace.marker.size,
      color: trace.marker.color,
      symbol: trace.marker.symbol,
      opacity: trace.marker.opacity,
      line: trace.marker.line,
    };
  }
  if (trace.type === 'bar') {
    if (trace.bar?.orientation) plotTrace.orientation = trace.bar.orientation;
    if (trace.bar?.width !== undefined) plotTrace.width = trace.bar.width;
    if (trace.textposition) plotTrace.textposition = trace.textposition;
    if (trace.texttemplate) plotTrace.texttemplate = trace.texttemplate;
  }

  return plotTrace;
}

/** Apply chart-wide bar settings consistently to every preview data source. */
export function applyBarLayout(chartLayout: PlotlySeries, layout?: ChartLayout) {
  if (layout?.barmode) chartLayout.barmode = layout.barmode;
  if (layout?.bargap !== undefined) chartLayout.bargap = layout.bargap;
  if (layout?.bargroupgap !== undefined) chartLayout.bargroupgap = layout.bargroupgap;
}
