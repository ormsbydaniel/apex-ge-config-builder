import { pieTraceProps, effectiveSliceColors } from '@/utils/charts/pieStyle';
import type { Category } from '@/types/category';
import { sortRowsByX } from '@/utils/charts/csvRows';
import { toPlotlyErrorBar } from '@/utils/charts/errorBars';
import React, { useMemo } from 'react';
import PlotImport from 'react-plotly.js';

// react-plotly.js is CommonJS; depending on bundler interop it can arrive wrapped in { default }.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const Plot = ((PlotImport as any)?.default ?? PlotImport) as typeof PlotImport;
import { ChartConfig } from '@/types/chart';
import { ParsedCSVData } from '@/utils/csvParser';
import { applyBarLayout, buildSeriesTrace } from '@/utils/charts/plotlySeries';
import { timeSeriesTraceValues } from '@/utils/charts/timeSeriesSample';
import { evaluateExpressionColumn, evaluateSpectralExpression } from '@/utils/charts/expression';
import { applyTraceFilter, pinFilterBuckets } from '@/utils/charts/traceFilter';

/**
 * Convert date string from DD-MM-YYYY format to YYYY-MM-DD (ISO format)
 */
function convertToISODate(value: string): string {
  // Check if it's DD-MM-YYYY or DD/MM/YYYY format
  const ddmmyyyyMatch = value.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (ddmmyyyyMatch) {
    const [, day, month, year] = ddmmyyyyMatch;
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }
  return value;
}

interface PlotlyChartViewerProps {
  config: ChartConfig;
  data: ParsedCSVData;
  height?: number;
  /** Optional sample Y-values for pixelValues preview (one value per x label) */
  sampleData?: number[];
  /** Optional X labels (dates) for pixelTimeSeries preview */
  sampleXLabels?: string[];
  /** Optional per-date band values for pixelTimeSeries preview (aligned with sampleXLabels) */
  sampleSeries?: (number[] | null)[];
  /** Band names of the sampled COGs, so band and expression traces resolve names. */
  sampleBandNames?: string[];
  /** Layer categories; their colours take precedence for inline pie slices, as in the Explorer. */
  categories?: Category[];
  /** Real values for inline (Field Values) fields, sampled from one feature; in memory only. */
  inlineValues?: number[];
}

export function PlotlyChartViewer({ config, data, height = 400, sampleData, sampleXLabels, sampleSeries, sampleBandNames, categories, inlineValues }: PlotlyChartViewerProps) {
  const isPixelValues = config.sources?.[0]?.type === 'pixelValues';
  const isPixelTimeSeries = config.sources?.[0]?.type === 'pixelTimeSeries';
  const isInline = config.sources?.[0]?.type === 'inline';

  const preview = useMemo(() => {
    // Inline (Field Values): synthesize data from sources[0].fields
    let workingData: ParsedCSVData = data;
    if (isInline) {
      const fields = (config.sources?.[0]?.fields as string[] | undefined) || [];
      if (fields.length === 0) {
        return { plotData: [], layout: {}, isValid: false, message: 'Add fields to sources[0].fields to render this chart' };
      }

      const firstTrace = config.traces?.[0];
      const isPie = firstTrace?.type === 'pie' || config.chartType === 'pie';

      // Placeholder values — equal weighting until real GeoJSON wiring lands
      const placeholderValues = inlineValues && inlineValues.length === fields.length ? inlineValues : fields.map(() => 1);

      if (isPie) {
        const trace: any = {
          type: 'pie',
          labels: fields,
          values: placeholderValues,
          ...pieTraceProps(firstTrace as any, fields, categories),
        };

        const pieLayout: any = {
          height: config.layout?.height || height,
          showlegend: config.layout?.showlegend !== false,
          margin: { t: 20, r: 30, b: 30, l: 30 },
        };
        if (config.layout?.legend) pieLayout.legend = config.layout.legend;

        return { plotData: [trace], layout: pieLayout, isValid: true, message: '' };
      }

      if (firstTrace?.type === 'bar') {
        const horizontal = (firstTrace as any).orientation === 'h';
        const { marker: m, orientation: _o, bar: _b, y: _y, ...rest } = firstTrace as any;
        const trace: any = {
          ...rest,
          type: 'bar',
          ...(horizontal ? { orientation: 'h', x: placeholderValues, y: fields } : { x: fields, y: placeholderValues }),
          marker: { ...(m || {}), color: effectiveSliceColors(firstTrace as any, fields, categories) },
        };
        const barLayout: any = {
          height: config.layout?.height || height,
          showlegend: false,
          margin: { t: 20, r: 30, b: horizontal ? 50 : 90, l: horizontal ? 120 : 60 },
          xaxis: { ...(horizontal ? {} : { tickangle: -45 }), ...(config.layout?.xaxis || {}) },
          yaxis: { ...(config.layout?.yaxis || {}) },
        };
        return { plotData: [trace], layout: barLayout, isValid: true, message: '' };
      }

      // Non-pie inline — synthesize { field, value } rows and fall through to XY pipeline
      workingData = {
        columns: ['field', 'value'],
        data: fields.map((f, i) => ({ field: f, value: placeholderValues[i] })),
      } as ParsedCSVData;
    }


    // Handle pixelTimeSeries preview — X labels are the layer's dates
    if (isPixelTimeSeries) {
      const xLabels = sampleXLabels && sampleXLabels.length > 0 ? sampleXLabels : [];
      if (xLabels.length === 0) {
        return { plotData: [], layout: {}, isValid: false, message: 'No dated datasets available for this layer' };
      }
      const yValues = xLabels.map((_, i) => i + 1);

      const hasSamples = !!sampleSeries && sampleSeries.length === xLabels.length;
      const plotTraces = (config.traces || []).map((trace, index) =>
        buildSeriesTrace(trace, index, xLabels, hasSamples ? timeSeriesTraceValues(trace, sampleSeries!, sampleBandNames) : yValues)
      );

      const chartLayout: any = {
        height: config.layout?.height || height,
        showlegend: config.layout?.showlegend !== false,
        margin: { t: 20, r: 30, b: 50, l: 60 },
        xaxis: buildAxis(config.layout?.xaxis, config.traces?.some(trace => trace.type === 'bar' && trace.bar?.orientation === 'h') ? 'Value' : 'Date'),
        yaxis: buildAxis(config.layout?.yaxis, config.traces?.some(trace => trace.type === 'bar' && trace.bar?.orientation === 'h') ? 'Date' : 'Value'),
      };
      if (config.layout?.legend) chartLayout.legend = config.layout.legend;
      applyBarLayout(chartLayout, config.layout);

      return {
        plotData: plotTraces,
        layout: chartLayout,
        isValid: plotTraces.length > 0,
        message: plotTraces.length === 0 ? 'Add at least one trace' : '',
      };
    }

    // Handle pixelValues preview with sampleData
    if (isPixelValues && Array.isArray(config.x) && config.x.length > 0) {
      const xLabels = config.x as string[];
      const yValues = sampleData || xLabels.map(() => 0);

      const plotTraces = (config.traces || []).map((trace, index) =>
        buildSeriesTrace(trace, index, xLabels,
          typeof trace.expression === 'string' && trace.expression.trim()
            ? evaluateSpectralExpression(trace.expression, yValues)
            : yValues)
      );

      const chartLayout: any = {
        height: config.layout?.height || height,
        showlegend: config.layout?.showlegend !== false,
        margin: { t: 20, r: 30, b: 50, l: 60 },
        xaxis: buildAxis(config.layout?.xaxis, config.traces?.some(trace => trace.type === 'bar' && trace.bar?.orientation === 'h') ? 'Value' : 'Band'),
        yaxis: buildAxis(config.layout?.yaxis, config.traces?.some(trace => trace.type === 'bar' && trace.bar?.orientation === 'h') ? 'Band' : 'Value'),
      };

      if (config.layout?.legend) chartLayout.legend = config.layout.legend;
      applyBarLayout(chartLayout, config.layout);

      return {
        plotData: plotTraces,
        layout: chartLayout,
        isValid: plotTraces.length > 0,
        message: plotTraces.length === 0 ? 'Add at least one trace' : '',
      };
    }

    // sources[0].sortRows === 'x': sort rows by the X column before plotting
    if (config.sources?.[0]?.sortRows === 'x' && typeof config.x === 'string' && workingData.data.length) {
      workingData = { ...workingData, data: sortRowsByX(workingData.data as Record<string, unknown>[], config.x) } as ParsedCSVData;
    }

    // Check if we have valid configuration
    if (!workingData.columns.length || !workingData.data.length) {
      return { plotData: [], layout: {}, isValid: false, message: 'No data available' };
    }

    // Handle pie charts
    if (config.chartType === 'pie' && config.pie) {
      const pieConfig = config.pie;
      if (!pieConfig.labels || !pieConfig.values) {
        return { plotData: [], layout: {}, isValid: false, message: 'Configure labels and values for pie chart' };
      }

      const labels = workingData.data.map(row => row[pieConfig.labels!]);
      const values = workingData.data.map(row => row[pieConfig.values!]);

      const trace: any = {
        type: 'pie',
        labels,
        values,
        ...pieTraceProps({
          ...pieConfig,
          marker: {
            ...(pieConfig.marker || {}),
            ...(pieConfig.colors ? { colors: pieConfig.colors } : {}),
          },
        }, []),
      };

      const pieLayout: any = {
        height: config.layout?.height || height,
        showlegend: config.layout?.showlegend !== false,
        margin: { t: 20, r: 30, b: 30, l: 30 },
      };

      if (config.layout?.legend) {
        pieLayout.legend = config.layout.legend;
      }

      return { plotData: [trace], layout: pieLayout, isValid: true, message: '' };
    }

    // Handle XY charts (scatter, bar, histogram)
    if (!config.x && config.traces?.[0]?.type !== 'histogram') {
      return { plotData: [], layout: {}, isValid: false, message: 'Configure X-axis column' };
    }

    if (!config.traces?.length) {
      return { plotData: [], layout: {}, isValid: false, message: 'Add at least one trace' };
    }

    const isDateAxis = config.layout?.xaxis?.type === 'date';
    const xData = config.x
      ? (Array.isArray(config.x)
        ? config.x
        : workingData.data.map(row => {
            const value = row[config.x as string];
            if (isDateAxis && typeof value === 'string') {
              return convertToISODate(value);
            }
            return value;
          }))
      : [];

    const plotTraces = config.traces.map((trace, index) => {
      const plotTrace: any = {
        name: trace.name || trace.y || `Trace ${index + 1}`,
        showlegend: trace.showlegend !== false,
      };

      // Handle histogram specially - y becomes x for binning
      if (trace.type === 'histogram') {
        plotTrace.type = 'histogram';
        plotTrace.x = trace.y ? workingData.data.map(row => row[trace.y!]) : [];
        
        if (trace.histogram?.nbinsx) {
          plotTrace.nbinsx = trace.histogram.nbinsx;
        }
        if (trace.histogram?.histnorm) {
          plotTrace.histnorm = trace.histogram.histnorm;
        }
        if (trace.marker?.color) {
          plotTrace.marker = { color: trace.marker.color };
        }
      } else {
        const series: any = buildSeriesTrace(
          trace,
          index,
          xData,
          typeof trace.expression === 'string' && trace.expression.trim()
            ? evaluateExpressionColumn(trace.expression, workingData.data as Record<string, unknown>[])
            : trace.y ? workingData.data.map(row => row[trace.y!]) : []
        );
        const errorBar = toPlotlyErrorBar(trace, workingData.data as Record<string, unknown>[]);
        if (errorBar) {
          if (series.orientation === 'h') series.error_x = errorBar; else series.error_y = errorBar;
        }
        return series;
      }

      return plotTrace;
    });

    // Build layout
    const chartLayout: any = {
      height: config.layout?.height || height,
      showlegend: config.layout?.showlegend !== false,
      margin: { t: 20, r: 30, b: 50, l: 60 },
    };

    applyBarLayout(chartLayout, config.layout);

    if (config.layout?.legend) {
      chartLayout.legend = config.layout.legend;
    }

    // X-axis configuration
    const isHistogram = config.traces.some(t => t.type === 'histogram');
    const hasHorizontalBars = config.traces.some(t => t.type === 'bar' && t.bar?.orientation === 'h');
    const xDefault = isHistogram || hasHorizontalBars
      ? config.traces[0]?.y
      : (typeof config.x === 'string' ? config.x : undefined);
    chartLayout.xaxis = buildAxis(config.layout?.xaxis, xDefault);

    // Y-axis configuration
    const yDefault = isHistogram
      ? 'Count'
      : hasHorizontalBars && typeof config.x === 'string' ? config.x : undefined;
    chartLayout.yaxis = buildAxis(config.layout?.yaxis, yDefault);

    return { plotData: plotTraces, layout: chartLayout, isValid: true, message: '' };
  }, [config, data, height, sampleData, sampleXLabels, sampleSeries, sampleBandNames, categories, inlineValues, isPixelValues, isPixelTimeSeries, isInline]);

  const { plotData, layout, isValid, message } = useMemo(() => {
    const filtered = preview.plotData.map((trace, index) => {
      const saved = config.traces?.[index];
      return applyTraceFilter({ ...trace,
        ...(saved?.hovertemplate !== undefined ? { hovertemplate: saved.hovertemplate } : {}),
        ...(saved?.customdata !== undefined ? { customdata: saved.customdata } : {}),
      }, saved?.filter, { pixel: isPixelValues || isPixelTimeSeries, categories, traceIndex: index });
    });
    const filteredLayout = { ...preview.layout };
    pinFilterBuckets(filtered, filteredLayout);
    const hasValues = filtered.some(trace => (trace.type === 'pie' ? trace.values : trace.type === 'histogram' ? trace.x : trace.y)?.length > 0);
    return { ...preview, plotData: filtered, layout: filteredLayout,
      isValid: preview.isValid && hasValues,
      message: preview.isValid && !hasValues ? 'No values remain after filtering' : preview.message,
    };
  }, [preview, config.traces, isPixelValues, isPixelTimeSeries, categories]);

  if (!isValid) {
    return (
      <div className="flex items-center justify-center h-64 bg-muted/30 rounded-lg border border-dashed">
        <p className="text-sm text-muted-foreground">{message}</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      {(config.title || config.subtitle) && (
        <div className="text-center mb-2">
          {config.title && (
            <div className="text-base font-semibold text-foreground leading-tight">
              {config.title}
            </div>
          )}
          {config.subtitle && (
            <div className="text-sm text-muted-foreground leading-tight">
              {config.subtitle}
            </div>
          )}
        </div>
      )}
      <Plot
        data={plotData}
        layout={layout}
        config={{ responsive: true, displayModeBar: false }}
        style={{ width: '100%' }}
      />
      <div className="text-xs text-muted-foreground text-center mt-2">
        {getChartInfo(config, data)}
      </div>
    </div>
  );
}

/**
 * Pass the stored axis config through to Plotly. Stored shape already
 * matches Plotly v2 spec (title is { text, font }). Only normalizes the
 * "auto" type sentinel and applies a default title when none is set.
 */
function buildAxis(axis: ChartConfig['layout']['xaxis'] | undefined, defaultTitle?: string) {
  const out: any = { ...(axis || {}) };
  if (out.type === '-') delete out.type;
  const hasTitleText = out.title && typeof out.title === 'object' && (out.title as any).text;
  if (!hasTitleText && defaultTitle) {
    out.title = { ...(out.title || {}), text: defaultTitle };
  }
  return out;
}

function getChartInfo(config: ChartConfig, data: ParsedCSVData): string {
  const chartType = config.chartType === 'pie' 
    ? 'Pie Chart' 
    : config.traces?.some(t => t.type === 'histogram')
      ? 'Histogram'
      : config.traces?.some(t => t.type === 'bar')
        ? (config.traces.some(t => t.type === 'bar' && t.bar?.orientation === 'h') ? 'Bar (horizontal)' : 'Bar (vertical)')
        : config.traces?.some(t => t.fill && t.fill !== 'none')
          ? 'Area Chart'
          : 'Line Chart';

  const traceCount = config.chartType === 'pie' ? 1 : (config.traces?.length || 0);
  const points = data.data.length;

  return `${chartType}: ${traceCount} trace(s), ${points} points`;
}
