import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { isBarChart } from '@/utils/charts/barSort';
import { Save, X, Database, Globe, ChevronDown, ChevronRight, ArrowLeft, Trash2 } from 'lucide-react';
import { Service, LayerInfo } from '@/types/config';
import { DataSourceItem } from '@/types/dataSource';
import { ChartConfig, ChartSource, ChartTrace } from '@/types/chart';

import { useToast } from '@/hooks/use-toast';
import { useConfig } from '@/contexts/ConfigContext';
import { ServiceSelectionModal } from './ServiceSelectionModals';
import { ServiceCardList } from './ServiceCardList';
import { Dialog as ServicePickerDialog, DialogContent as ServicePickerContent, DialogHeader as ServicePickerHeader, DialogTitle as ServicePickerTitle, DialogDescription as ServicePickerDescription } from '@/components/ui/dialog';
import { ExpressionsEditor } from '@/components/charts/ExpressionsEditor';
import { bandAliases, canonicalizeBandExpression, SPECTRAL_EXPRESSION_PRESETS } from '@/utils/charts/expression';
import { timeSeriesIndexPresets } from '@/utils/charts/bandPresets';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChartTypeSelector } from '@/components/charts/ChartTypeSelector';
import { CsvColumnPicker } from '@/components/charts/CsvColumnPicker';
import { TraceEditor } from '@/components/charts/TraceEditor';
import { TraceStyleSelector } from '@/components/charts/TraceStyleSelector';
import { ErrorBarsEditor } from '@/components/charts/ErrorBarsEditor';
import { ErrorBarStyleEditor } from '@/components/charts/ErrorBarStyleEditor';
import { SpectralSeriesToggle } from '@/components/charts/SpectralSeriesToggle';
import { TimeSeriesBandList } from '@/components/charts/TimeSeriesBandList';
import { bandExpressionName, bandExpressionRef } from '@/utils/charts/bandPresets';
import { getBandNames } from '@/utils/charts/bandNames';
import { assignBandRefs, normaliseBandRef, bandDisplayName, bandNumberOf } from '@/utils/charts/timeSeriesTraces';
import { PieEditor } from '@/components/charts/PieEditor';
import { PieStyleEditor } from '@/components/charts/PieStyleEditor';
import { cleanFieldValuesTrace, matchCategoryColors } from '@/utils/charts/pieStyle';
import type { Category } from '@/types/category';
import { HistogramEditor } from '@/components/charts/HistogramEditor';
import { PlotlyChartViewer } from '@/components/charts/PlotlyChartViewer';
import { ChartSettingsPanel } from '@/components/charts/ChartSettingsPanel';
import { BarLayoutControls } from '@/components/charts/BarLayoutControls';
import { BarOptionsEditor } from '@/components/charts/BarOptionsEditor';
import { TraceFilterEditor } from '@/components/charts/TraceFilterEditor';
import { useChartEditorState } from '@/hooks/useChartEditorState';
import { fetchAndParseCSV, type ParsedCSVData } from '@/utils/csvParser';
import { WorkflowChartData } from '@/components/charts/WorkflowChartData';
import type { AlgorithmChartContext } from '@/utils/charts/algorithmDefinition';
import { saveWorkflowChart } from '@/utils/charts/workflowChart';
import { addCsvColumnTrace } from '@/utils/charts/csvColumnTraces';
import { fetchCogHeaderMetadata } from '@/utils/cogMetadata';
import { resolveDataSourceInspectionAccess } from '@/utils/stacAssetFormat';

const SOURCE_TYPE_LABELS: Record<string, string> = {
  direct: 'CSV (direct URL)',
  service: 'CSV (from service)',
  pixelValues: 'Pixel values',
  pixelTimeSeries: 'Pixel time series',
  fieldValues: 'Field values',
};

// Resolve the readable COG URL for a dataset (STAC assets resolve in memory only, never saved)
async function resolveCogUrl(source: DataSourceItem): Promise<string> {
  const access = await resolveDataSourceInspectionAccess(source);
  if (!access || access.format !== 'cog') throw new Error('No readable COG asset');
  return access.url;
}
import { fetchCogCenterPixel } from '@/utils/cogSamplePixel';
import { pickSampleIndices, runLimited } from '@/utils/charts/timeSeriesSample';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertTriangle, Activity, Loader2, Tag, Settings2, ListTree, TrendingUp, Link2, Copy } from 'lucide-react';
import { sampleSourceData } from '@/utils/vectorStyle/sampleSourceData';
import { rankLookupFields, type LookupFieldCandidate } from '@/utils/charts/lookupUrl';
import { BandLabelEditorDialog } from './BandLabelEditorDialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { HelpCircle } from 'lucide-react';
import { TimeSeriesSamplingOptions } from '@/components/charts/TimeSeriesSamplingOptions';
import { samplingDraftFrom, samplingOptionsFromDraft } from '@/utils/charts/timeSeriesSampling';
import { FieldValuesFieldList } from '@/components/charts/FieldValuesFieldList';
import { FeatureSampleNavigator } from '@/components/charts/FeatureSampleNavigator';
import { loadSampleFeatures, featureValues, featureLabel, type FeatureSample } from '@/utils/charts/fieldValuesSample';

interface ChartSourceFormProps {
  workflowContext?: AlgorithmChartContext;
  services: Service[];
  onAddChart: (chart: ChartConfig) => void;
  onCancel: () => void;
  editingChart?: ChartConfig;
  editingIndex?: number;
  onUpdateChart?: (chart: ChartConfig, chartIndex: number) => void;
  cogSources?: DataSourceItem[];
  timeSeriesCogSources?: DataSourceItem[];
  vectorSources?: DataSourceItem[];
  /** Layer categories, used to colour Field Values pie slices as the Explorer does. */
  categories?: Category[];
}

export function ChartSourceForm({
  services,
  onAddChart,
  onCancel,
  editingChart,
  editingIndex,
  onUpdateChart,
  cogSources = [],
  timeSeriesCogSources = [],
  vectorSources = [],
  categories,
  workflowContext
}: ChartSourceFormProps) {
  const { toast } = useToast();
  const { dispatch } = useConfig();
  
  const [sourceType, setSourceType] = useState<'service' | 'direct' | 'pixelValues' | 'pixelTimeSeries' | 'fieldValues'>(
    !workflowContext && editingChart?.sources?.[0]?.type === 'pixelValues'
      ? 'pixelValues'
      : editingChart?.sources?.[0]?.type === 'pixelTimeSeries'
        ? 'pixelTimeSeries'
        : editingChart?.sources?.[0]?.type === 'inline'
          ? 'fieldValues'
          : 'direct'
  );
  // Page 1 = data source cards, page 2 = editor. Editing an existing chart opens on page 2.
  const [page, setPage] = useState<1 | 2>(editingChart || workflowContext ? 2 : 1);
  /** Trace index whose error bars are being styled (null = styling the series itself). */
  const [errorBarStyleIndex, setErrorBarStyleIndex] = useState<number | null>(null);
  const pickSource = (t: typeof sourceType) => { setSourceType(t); setPage(2); };
  // Time-series band is a 1-based reference saved as `y` on each band trace (CHARTS.md);
  // a deprecated source `bandIndex` (0-based) or source `band` is converted on load.
  const [timeSeriesBand] = useState<string>(() => {
    const src = editingChart?.sources?.[0];
    if (src?.type !== 'pixelTimeSeries') return 'band_1';
    const traceY = editingChart?.traces?.find(t => typeof t.expression !== 'string' && t.y != null)?.y;
    if (traceY != null) return /^\d+$/.test(String(traceY)) ? `band_${traceY}` : String(traceY);
    if (typeof src.bandIndex === 'number') return `band_${src.bandIndex + 1}`;
    const legacy = src.band as unknown;
    if (typeof legacy === 'number') return `band_${legacy}`;
    if (typeof legacy === 'string' && legacy) return legacy;
    return 'band_1';
  });
  const [tsBandCount, setTsBandCount] = useState<number>(0);
  const [tsBandLoading, setTsBandLoading] = useState(false);
  const tsBandFetchRef = useRef(0);
  const [selectedCogIndex, setSelectedCogIndex] = useState<number>(0);
  const [bandLabels, setBandLabels] = useState<string[]>([]);
  const [bandLabelDialogOpen, setBandLabelDialogOpen] = useState(false);
  const [bandCount, setBandCount] = useState<number>(0);
  const [bandLoading, setBandLoading] = useState(false);
  const bandFetchRef = useRef(0);
  const [samplePixelValues, setSamplePixelValues] = useState<number[] | null>(null);
  const [inlineFields, setInlineFields] = useState<string[]>(
    Array.isArray(editingChart?.sources?.[0]?.fields) ? (editingChart!.sources![0].fields as string[]) : []
  );
  const [sampleLoading, setSampleLoading] = useState(false);
  const sampleFetchRef = useRef(0);
  const [directUrl, setDirectUrl] = useState(editingChart?.sources?.[0]?.url || '');
  const directUrlButtonRef = useRef<HTMLButtonElement>(null);
  // Lookup URL: each feature's attribute holds its own CSV URL. The sample URL
  // (directUrl) only drives the preview and column detection; it is never saved.
  const [csvMode, setCsvMode] = useState<'direct' | 'lookup'>(
    editingChart?.sources?.[0]?.type === 'lookupURL' ? 'lookup' : 'direct'
  );
  const [lookupField, setLookupField] = useState<string>(editingChart?.sources?.[0]?.field || '');
  const [lookupDatasetIndex, setLookupDatasetIndex] = useState(0);
  const [lookupCandidates, setLookupCandidates] = useState<LookupFieldCandidate[]>([]);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [showSamplePicker, setShowSamplePicker] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [chartTitle, setChartTitle] = useState(editingChart?.title || '');
  const [chartSubtitle, setChartSubtitle] = useState(editingChart?.subtitle || '');
  const [chartLabel, setChartLabel] = useState(editingChart?.sources?.[0]?.label || '');
  const [tsSampling, setTsSampling] = useState(() => samplingDraftFrom(editingChart?.sources?.[0]?.type === 'pixelTimeSeries' ? editingChart.sources[0] : undefined));
  const [sortRowsByXColumn, setSortRowsByXColumn] = useState(editingChart?.sources?.[0]?.sortRows === 'x');
  
  // Modal state for service selection
  const [selectedServiceForModal, setSelectedServiceForModal] = useState<Service | null>(null);
  const [showServiceModal, setShowServiceModal] = useState(false);

  // Chart configuration sections — when editing an existing chart,
  // collapse everything except Preview so the user sees the chart first.
  const isEditMode = editingChart !== undefined;
  const [configOpen, setConfigOpen] = useState(!isEditMode);
  const [titleOpen, setTitleOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(true);
  const [activeTab, setActiveTab] = useState(editingChart !== undefined ? 'title' : 'data');
  
  const [workflowSample, setWorkflowSample] = useState<ParsedCSVData>({ columns: [], data: [] });
  const [workflowSampleLabel, setWorkflowSampleLabel] = useState('');
  const workflowColumnsRef = useRef('');
  const initialEditorConfig = useMemo(() => workflowContext && editingChart ? saveWorkflowChart(editingChart) : editingChart,
    [editingChart, workflowContext?.serviceId, workflowContext?.serviceProvider]);

  // Use chart editor state hook
  const {
    config: chartConfig,
    setConfig: setChartConfig,
    parsedData,
    numericColumns,
    selectedTraceIndex,
    setSelectedTraceIndex,
    isLoading: csvLoading,
  } = useChartEditorState({
    // IMPORTANT: pass through the actual chart when editing so the form is populated.
    // In "add" mode, let the hook initialize its own defaults; we then sync sources from directUrl.
    initialConfig: initialEditorConfig,
    sampleData: workflowContext ? workflowSample : undefined,
  });
  
  const handleWorkflowSample = useCallback((data: ParsedCSVData, defaultX?: string, label = '') => {
    setWorkflowSample(data);
    setWorkflowSampleLabel(label);
    if (data.columns.length === 0) return;
    const columnsKey = JSON.stringify(data.columns);
    const selectAll = !editingChart && columnsKey !== workflowColumnsRef.current;
    workflowColumnsRef.current = columnsKey;
    setChartConfig(previous => {
      const x = typeof previous.x === 'string' && data.columns.includes(previous.x)
        ? previous.x : defaultX ?? data.columns[0];
      if (editingChart) return previous.x ? previous : { ...previous, x };
      if (!selectAll) return previous;
      const retained = (previous.traces ?? []).filter(trace => trace.expression || data.columns.includes(trace.y ?? '') && trace.y !== x);
      const traces = data.columns.filter(column => column && column !== x)
        .reduce((selected, column) => addCsvColumnTrace(selected, column), retained);
      return { ...previous, x, traces };
    });
  }, [editingChart, setChartConfig]);

  // Get available columns from parsed data
  const availableColumns = parsedData.columns;

  // Stabilize cogSources to prevent effect re-triggers from parent re-renders
  const cogSourcesKey = cogSources.map(s => `${s.url || ''}:${(s.assets || []).join(',')}:${JSON.stringify(s.assetFormats || {})}`).join('|');
  const stableCogSources = useMemo(() => cogSources, [cogSourcesKey]);

  // Track dirty state
  const [isDirty, setIsDirty] = useState(false);

  // Sync form state with editingChart when it changes
  useEffect(() => {
    if (editingChart) {
      setDirectUrl(editingChart.sources?.[0]?.url || '');
      setChartTitle(editingChart.title || '');
      setChartSubtitle(editingChart.subtitle || '');
      setChartLabel(editingChart.sources?.[0]?.label || '');
      setIsDirty(false);
    }
  }, [editingChart]);

  // Initialize band labels from editingChart if pixelValues
  useEffect(() => {
    if (editingChart?.sources?.[0]?.type === 'pixelValues' && Array.isArray(editingChart.x)) {
      setBandLabels(editingChart.x as string[]);
      setBandCount((editingChart.x as string[]).length);
    }
  }, [editingChart]);

  // Hydrate inline fields when editing an existing inline chart
  useEffect(() => {
    if (editingChart?.sources?.[0]?.type === 'inline' && Array.isArray(editingChart.sources[0].fields)) {
      setInlineFields(editingChart.sources[0].fields as string[]);
    }
  }, [editingChart]);

  // When entering Field Values mode, default chartConfig to a Pie shape
  // matching the target inline JSON contract (x:'field', traces[0]={y:'value', type:'pie'}).
  useEffect(() => {
    if (sourceType !== 'fieldValues') return;
    setChartConfig(prev => {
      const firstTrace = prev.traces?.[0];
      const alreadyPie = firstTrace?.type === 'pie' || firstTrace?.type === 'bar' || prev.chartType === 'pie';
      if (alreadyPie && prev.x === 'field') return prev;
      return {
        ...prev,
        chartType: 'pie',
        x: 'field',
        traces: [{ y: 'value', type: 'pie' }],
        layout: { height: 400, showlegend: true, ...(prev.layout || {}) },
      };
    });
  }, [sourceType, setChartConfig]);

  // Fetch COG header metadata to detect band count when source changes
  useEffect(() => {
    if (sourceType !== 'pixelValues' || stableCogSources.length === 0) return;
    const source = stableCogSources[selectedCogIndex];
    if (!source?.url) return;

    const requestId = ++bandFetchRef.current;
    setBandLoading(true);

    resolveCogUrl(source).then(fetchCogHeaderMetadata)
      .then((meta) => {
        if (requestId !== bandFetchRef.current) return;
        const count = meta.samplesPerPixel || 1;
        setBandCount(count);

        // Only auto-populate if labels are empty or count changed
        // Prefer the data entry's band names; otherwise number the bands from 1
        const names = getBandNames(source);
        setBandLabels(prev => {
          // Keep labels the user typed; fill numbered or missing ones with the band names
          if (prev.length === count) return prev.map((l, i) => (!l || l === String(i + 1) ? names[i] || l : l));
          return Array.from({ length: count }, (_, i) => names[i] || String(i + 1));
        });
      })
      .catch(() => {
        if (requestId !== bandFetchRef.current) return;
        if (bandCount === 0) {
          setBandCount(1);
          setBandLabels(['1']);
        }
      })
      .finally(() => {
        if (requestId === bandFetchRef.current) setBandLoading(false);
      });
  }, [sourceType, selectedCogIndex, stableCogSources]);

  // Sync band labels to chartConfig.x and ensure a default trace exists
  useEffect(() => {
    if (sourceType !== 'pixelValues' || bandLabels.length === 0) return;
    setChartConfig(prev => {
      const updates: Partial<ChartConfig> = { x: bandLabels };
      if (!prev.traces || prev.traces.length === 0) {
        updates.traces = [{ name: 'Reflectance', type: 'scatter', mode: 'lines' }];
        setSelectedTraceIndex(0);
      }
      return { ...prev, ...updates };
    });
  }, [bandLabels, sourceType, setChartConfig, setSelectedTraceIndex]);

  // Fetch sample pixel values from COG center when bands are ready
  useEffect(() => {
    if (sourceType !== 'pixelValues' || stableCogSources.length === 0 || bandCount === 0) {
      setSamplePixelValues(null);
      return;
    }
    const source = stableCogSources[selectedCogIndex];
    if (!source?.url) return;

    const requestId = ++sampleFetchRef.current;
    setSampleLoading(true);

    resolveCogUrl(source).then(fetchCogCenterPixel)
      .then((result) => {
        if (requestId !== sampleFetchRef.current) return;
        setSamplePixelValues(result.bandValues);
      })
      .catch(() => {
        if (requestId !== sampleFetchRef.current) return;
        setSamplePixelValues(null);
      })
      .finally(() => {
        if (requestId === sampleFetchRef.current) setSampleLoading(false);
      });
  }, [sourceType, selectedCogIndex, stableCogSources, bandCount]);

  // ---- Pixel Time Series -------------------------------------------------
  // A layer qualifies when it has more than one COG dataset carrying timestamps.
  const timeSeriesKey = timeSeriesCogSources
    .map(s => `${s.url || ''}:${(s.timestamps || []).join(',')}:${getBandNames(s).join(',')}`)
    .join('|');
  const stableTimeSeriesSources = useMemo(() => timeSeriesCogSources, [timeSeriesKey]);
  const tsBandNames = useMemo(() => getBandNames(stableTimeSeriesSources[0]), [stableTimeSeriesSources]);

  const timeSeriesDates = useMemo(() => {
    const stamps = stableTimeSeriesSources
      .flatMap(s => (Array.isArray(s.timestamps) ? s.timestamps : []))
      .filter(t => typeof t === 'number' && !Number.isNaN(t))
      .sort((a, b) => a - b);
    return stamps.map(t => new Date(t * (t > 1e11 ? 1 : 1000)).toISOString().slice(0, 10));
  }, [stableTimeSeriesSources]);

  const canUseTimeSeries = stableTimeSeriesSources.length > 1 && timeSeriesDates.length > 1;

  // Sample one real pixel per date (capped, evenly spaced) at the first dataset's centre,
  // so every date reads the same location. Results only feed the preview, never the saved chart.
  const [tsSample, setTsSample] = useState<{ dates: string[]; values: (number[] | null)[] } | null>(null);
  const [tsSampleProgress, setTsSampleProgress] = useState<{ done: number; total: number } | null>(null);
  const tsSampleFetchRef = useRef(0);
  useEffect(() => {
    if (sourceType !== 'pixelTimeSeries' || !canUseTimeSeries) { setTsSample(null); return; }
    const entries = stableTimeSeriesSources
      .flatMap(s => (Array.isArray(s.timestamps) ? s.timestamps : [])
        .filter(t => typeof t === 'number' && !Number.isNaN(t))
        .map(t => ({ t, source: s })))
      .sort((a, b) => a.t - b.t);
    const picked = pickSampleIndices(entries.length).map(i => entries[i]);
    const dates = picked.map(e => new Date(e.t * (e.t > 1e11 ? 1 : 1000)).toISOString().slice(0, 10));
    const requestId = ++tsSampleFetchRef.current;
    setTsSample(null);
    setTsSampleProgress({ done: 0, total: picked.length });
    (async () => {
      let point: [number, number] | undefined;
      try { point = (await resolveCogUrl(picked[0].source).then(u => fetchCogCenterPixel(u))).point; } catch { /* use each file's centre */ }
      if (requestId !== tsSampleFetchRef.current) return;
      const cache = new Map<DataSourceItem, Promise<number[]>>();
      const read = (src: DataSourceItem) => {
        if (!cache.has(src)) cache.set(src, resolveCogUrl(src).then(u => fetchCogCenterPixel(u, point)).then(r => r.bandValues));
        return cache.get(src)!;
      };
      const values = await runLimited(picked.map(e => () => read(e.source)), 4, done => {
        if (requestId === tsSampleFetchRef.current) setTsSampleProgress({ done, total: picked.length });
      });
      if (requestId !== tsSampleFetchRef.current) return;
      setTsSample(values.some(v => v) ? { dates, values } : null);
      setTsSampleProgress(null);
    })();
  }, [sourceType, canUseTimeSeries, stableTimeSeriesSources]);

  // Detect band count from the first timestamped COG
  useEffect(() => {
    if (sourceType !== 'pixelTimeSeries' || stableTimeSeriesSources.length === 0) return;
    const first = stableTimeSeriesSources[0];
    if (!first?.url) return;

    const requestId = ++tsBandFetchRef.current;
    setTsBandLoading(true);
    resolveCogUrl(first).then(fetchCogHeaderMetadata)
      .then((meta) => {
        if (requestId !== tsBandFetchRef.current) return;
        setTsBandCount(meta.samplesPerPixel || 1);
      })
      .catch(() => {
        if (requestId !== tsBandFetchRef.current) return;
        setTsBandCount(1);
      })
      .finally(() => {
        if (requestId === tsBandFetchRef.current) setTsBandLoading(false);
      });
  }, [sourceType, stableTimeSeriesSources]);

  // Seed sensible defaults when entering Pixel Time Series mode
  useEffect(() => {
    if (sourceType !== 'pixelTimeSeries') return;
    setChartConfig(prev => {
      const next: ChartConfig = { ...prev, chartType: 'xy' };
      delete (next as any).x;
      delete (next as any).pie;
      if (!prev.traces || prev.traces.length === 0) {
        next.traces = assignBandRefs([{ name: bandDisplayName(bandNumberOf(timeSeriesBand, tsBandNames) || 1, tsBandNames), type: 'scatter', mode: 'lines+markers', y: timeSeriesBand }], timeSeriesBand);
        setSelectedTraceIndex(0);
      } else {
        next.traces = assignBandRefs(prev.traces, timeSeriesBand);
      }
      next.layout = {
        height: 360,
        showlegend: true,
        ...(prev.layout || {}),
        xaxis: {
          type: 'category',
          title: { text: 'Date' },
          ...(prev.layout?.xaxis || {}),
        },
        yaxis: {
          title: { text: 'Value' },
          ...(prev.layout?.yaxis || {}),
        },
      };
      return next;
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- timeSeriesBand is only the load-time fallback
  }, [sourceType, setChartConfig, setSelectedTraceIndex]);



  useEffect(() => {
    if (workflowContext) return;
    const trimmedUrl = directUrl.trim();
    const currentUrl = chartConfig.sources?.[0]?.url;
    
    if (trimmedUrl && trimmedUrl !== currentUrl) {
      setChartConfig(prev => ({
        ...prev,
        sources: [{ type: 'externalURL' as const, url: trimmedUrl, format: 'csv' as const }]
      }));
    }
  }, [directUrl, chartConfig.sources, setChartConfig, workflowContext]);

  // Track dirty state and update ConfigContext
  useEffect(() => {
    const hasUrl = directUrl.trim() !== '';
    const hasInlineFields = sourceType === 'fieldValues' && inlineFields.length > 0;
    if (hasUrl || hasInlineFields || workflowContext) {
      setIsDirty(true);
      dispatch({
        type: 'SET_UNSAVED_FORM_CHANGES',
        payload: { hasChanges: true, description: `Chart: ${directUrl || chartTitle || 'New Chart'}` }
      });
    }
  }, [directUrl, chartTitle, chartLabel, chartConfig, inlineFields, sourceType, dispatch]);

  const [servicePickerOpen, setServicePickerOpen] = useState(false);

  // Sample the chosen vector dataset for fields holding per-feature CSV URLs.
  const lookupSource = vectorSources[lookupDatasetIndex];
  // Parents may pass a fresh array each render; key sampling on content, not identity,
  // otherwise every render cancels the in-flight read and the spinner never ends.
  const lookupSourceKey = lookupSource ? JSON.stringify([lookupSource.url, lookupSource.format]) : '';
  const lookupSourceRef = useRef(lookupSource);
  lookupSourceRef.current = lookupSource;
  useEffect(() => {
    const lookupSource = lookupSourceRef.current;
    if (csvMode !== 'lookup' || !lookupSource) return;
    let cancelled = false;
    setLookupLoading(true);
    setLookupError(null);
    (async () => {
      try {
        const access = await resolveDataSourceInspectionAccess(lookupSource);
        if (!access) throw new Error('This dataset cannot be read for attributes.');
        const sample = await sampleSourceData(access.url, access.format);
        if (cancelled) return;
        if (sample.error) throw new Error(sample.error);
        const ranked = rankLookupFields(sample.fields);
        setLookupCandidates(ranked);
        setLookupField(prev => (prev && ranked.some(r => r.name === prev)) ? prev : (prev || ranked.find(r => r.looksLikeUrl)?.name || ''));
      } catch (e) {
        if (!cancelled) { setLookupCandidates([]); setLookupError(e instanceof Error ? e.message : 'Could not read the dataset.'); }
      } finally {
        if (!cancelled) setLookupLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [csvMode, lookupSourceKey]);

  const lookupSampleUrls = useMemo(
    () => lookupCandidates.find(c => c.name === lookupField)?.urls ?? [],
    [lookupCandidates, lookupField]
  );
  // Pick a sample feature's URL automatically so columns and preview load.
  useEffect(() => {
    if (csvMode !== 'lookup') return;
    if (lookupSampleUrls.length && !lookupSampleUrls.includes(directUrl)) setDirectUrl(lookupSampleUrls[0]);
  }, [csvMode, lookupSampleUrls, directUrl]);

  const handleServiceSelect = (service: Service) => {
    setServicePickerOpen(false);
    setSelectedServiceForModal(service);
    setShowServiceModal(true);
  };

  const returnToDirectUrl = () => {
    setSourceType('direct');
    directUrlButtonRef.current?.focus();
  };

  const handleServiceModalSelection = (
    selection: string | Array<{ url: string; format: string; datetime?: string } | { datasetIdentifier: string; layerIdentifier: string; serviceUrl: string; format: string; version?: string }>,
    layers: string = '',
    format?: string,
    datetime?: string,
    layerInfo?: LayerInfo
  ) => {
    // Handle catalogue selections (not supported for chart sources)
    if (Array.isArray(selection) && selection.length > 0 && 'datasetIdentifier' in selection[0]) {
      toast({
        title: "Catalogue not supported",
        description: "Catalogue layers cannot be used directly as chart sources. Please pick a CSV / external URL service.",
        variant: "destructive",
      });
      setShowServiceModal(false);
      setSelectedServiceForModal(null);
      returnToDirectUrl();
      return;
    }

    // Handle single selection
    if (typeof selection === 'string') {
      setDirectUrl(selection);
    }

    setShowServiceModal(false);
    setSelectedServiceForModal(null);
    returnToDirectUrl();
  };


  const handleServiceModalClose = () => {
    setShowServiceModal(false);
    setSelectedServiceForModal(null);
    returnToDirectUrl();
  };

  // Chart type helpers
  const getDisplayType = () => {
    const firstTrace = chartConfig.traces?.[0];
    if (firstTrace?.type === 'bar') return 'bar';
    if (chartConfig.pie || chartConfig.chartType === 'pie' || firstTrace?.type === 'pie') return 'pie';
    if (!firstTrace) return 'line';
    if (firstTrace.type === 'histogram') return 'histogram';
    if (firstTrace.fill && firstTrace.fill !== 'none') return 'area';
    return 'line';
  };

  const handleTypeChange = (newType: 'line' | 'area' | 'bar' | 'histogram' | 'pie') => {
    if (newType === 'pie') {
      // Convert to pie
      const firstTrace = chartConfig.traces?.[0];
      setChartConfig({
        ...chartConfig,
        pie: {
          labels: (typeof chartConfig.x === 'string' ? chartConfig.x : '') || '',
          values: firstTrace?.y || '',
          hole: 0
        },
        traces: firstTrace?.filter ? [{ type: 'pie', y: firstTrace.y, filter: firstTrace.filter }] : undefined
      });
    } else if (newType === 'histogram') {
      // Convert to histogram
      const firstTrace = chartConfig.traces?.[0];
      setChartConfig({
        ...chartConfig,
        pie: undefined,
        traces: [{
          y: firstTrace?.y || (typeof chartConfig.x === 'string' ? chartConfig.x : '') || '',
          type: 'histogram',
          name: 'Histogram'
        }]
      });
    } else {
      // Convert to XY chart
      if (chartConfig.pie) {
        setChartConfig({
          ...chartConfig,
          pie: undefined,
          x: chartConfig.pie.labels,
          traces: [{
            y: chartConfig.pie.values,
            ...(chartConfig.traces?.[0]?.filter ? { filter: chartConfig.traces[0].filter } : {}),
            type: newType === 'bar' ? 'bar' : 'scatter',
            mode: newType === 'bar' ? undefined : 'lines',
            fill: newType === 'area' ? 'tozeroy' : undefined
          }]
        });
      } else {
        // Update existing traces
        setChartConfig({
          ...chartConfig,
          traces: (chartConfig.traces || []).map(t => ({
            ...t,
            type: newType === 'bar' ? 'bar' : 'scatter',
            mode: newType === 'bar' ? undefined : 'lines',
            fill: newType === 'area' ? 'tozeroy' : undefined
          }))
        });
      }
    }
  };

  // Trace management
  const handleAddTrace = (column: string) => {
    const newTrace: ChartTrace = {
      y: column,
      name: column
    };
    setChartConfig({
      ...chartConfig,
      traces: [...(chartConfig.traces || []), newTrace]
    });
    setSelectedTraceIndex((chartConfig.traces || []).length);
  };

  const handleRemoveTrace = (index: number) => {
    const newTraces = [...(chartConfig.traces || [])];
    newTraces.splice(index, 1);
    setChartConfig({ ...chartConfig, traces: newTraces });
    if (selectedTraceIndex === index) {
      setSelectedTraceIndex(Math.max(0, index - 1));
    } else if (selectedTraceIndex > index) {
      setSelectedTraceIndex(selectedTraceIndex - 1);
    }
  };

  const handleUpdateTrace = (index: number, updates: Partial<ChartTrace>) => {
    const newTraces = [...(chartConfig.traces || [])];
    newTraces[index] = { ...newTraces[index], ...updates };
    setChartConfig({ ...chartConfig, traces: newTraces });
  };

  const handleReorderTraces = (newOrder: number[]) => {
    const oldTraces = chartConfig.traces || [];
    const newTraces = newOrder.map(i => oldTraces[i]);
    setChartConfig({ ...chartConfig, traces: newTraces });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (sourceType === 'pixelTimeSeries') {
      if (!canUseTimeSeries) {
        toast({
          title: "No COG time series",
          description: "This layer needs more than one COG dataset with timestamps.",
          variant: "destructive"
        });
        return;
      }

      // Band traces save `y` as a band reference; expression traces save only `expression`.
      const aliases = bandAliases(Math.max(tsBandCount, 1), tsBandNames);
      let invalidExpression: string | null = null;
      const tsTraces = (chartConfig.traces || []).map(t => {
        if (typeof t.expression !== 'string') return { ...t, y: normaliseBandRef(t.y, timeSeriesBand) };
        const canonical = canonicalizeBandExpression(t.expression, aliases);
        if (canonical === null) invalidExpression = t.name || t.expression;
        const { y: _y, ...rest } = t;
        return { ...rest, expression: canonical ?? t.expression };
      });
      if (invalidExpression) {
        toast({ title: "Invalid expression", description: `Fix the formula for "${invalidExpression}" in Expressions.`, variant: "destructive" });
        return;
      }
      const chartSource: ChartSource = {
        type: 'pixelTimeSeries',
        ...(chartLabel.trim() && { label: chartLabel.trim() }),
        ...samplingOptionsFromDraft(tsSampling)
      };

      const finalConfig: ChartConfig = {
        ...chartConfig,
        traces: tsTraces,
        title: chartTitle.trim() || undefined,
        subtitle: chartSubtitle.trim() || undefined,
        sources: [chartSource]
      };
      delete (finalConfig as any).x;

      dispatch({
        type: 'SET_UNSAVED_FORM_CHANGES',
        payload: { hasChanges: false, description: null }
      });

      if (editingChart && editingIndex !== undefined && onUpdateChart) {
        onUpdateChart(finalConfig, editingIndex);
        toast({ title: "Chart Updated", description: "Chart configuration has been updated." });
      } else {
        onAddChart(finalConfig);
        toast({ title: "Chart Added", description: "Chart has been added to the layer." });
      }
      return;
    }

    if (sourceType === 'pixelValues') {
      if (cogSources.length === 0) {
        toast({
          title: "No COG Sources",
          description: "This layer has no COG data sources configured.",
          variant: "destructive"
        });
        return;
      }

      const chartSource: ChartSource = {
        type: 'pixelValues',
        ...(chartLabel.trim() && { label: chartLabel.trim() })
      };

      const finalConfig: ChartConfig = {
        ...chartConfig,
        // pixelValues plots every band, so traces take no `y`
        traces: (chartConfig.traces || []).map(({ y: _y, ...t }) => t),
        title: chartTitle.trim() || undefined,
        subtitle: chartSubtitle.trim() || undefined,
        sources: [chartSource]
      };

      dispatch({
        type: 'SET_UNSAVED_FORM_CHANGES',
        payload: { hasChanges: false, description: null }
      });

      if (editingChart && editingIndex !== undefined && onUpdateChart) {
        onUpdateChart(finalConfig, editingIndex);
        toast({ title: "Chart Updated", description: "Chart configuration has been updated." });
      } else {
        onAddChart(finalConfig);
        toast({ title: "Chart Added", description: "Chart has been added to the layer." });
      }
      return;
    }

    if (sourceType === 'fieldValues') {
      const chartSource: ChartSource = {
        type: 'inline',
        fields: inlineFields,
        ...(chartLabel.trim() && { label: chartLabel.trim() })
      };

      const finalConfig: ChartConfig = {
        ...chartConfig,
        // Inline pie traces require `y: 'value'`; restore it in charts saved by the older editor too.
        x: 'field',
        traces: (chartConfig.traces || []).map(cleanFieldValuesTrace),
        title: chartTitle.trim() || undefined,
        subtitle: chartSubtitle.trim() || undefined,
        sources: [chartSource]
      };

      dispatch({
        type: 'SET_UNSAVED_FORM_CHANGES',
        payload: { hasChanges: false, description: null }
      });

      if (editingChart && editingIndex !== undefined && onUpdateChart) {
        onUpdateChart(finalConfig, editingIndex);
        toast({ title: "Chart Updated", description: "Chart configuration has been updated." });
      } else {
        onAddChart(finalConfig);
        toast({ title: "Chart Added", description: "Chart has been added to the layer." });
      }
      return;
    }

    if (!workflowContext && csvMode === 'lookup' && !lookupField) {
      toast({ title: "Missing field", description: "Pick the dataset field that holds each feature's CSV URL.", variant: "destructive" });
      return;
    }

    if (!workflowContext && csvMode !== 'lookup' && !directUrl.trim()) {
      toast({
        title: "Missing URL",
        description: "Please provide a chart data source URL.",
        variant: "destructive"
      });
      return;
    }

    const chartSource: ChartSource = csvMode === 'lookup' ? {
      type: 'lookupURL',
      field: lookupField,
      format: 'csv',
      ...(chartLabel.trim() && { label: chartLabel.trim() }),
      ...(sortRowsByXColumn && { sortRows: 'x' as const })
    } : {
      type: 'externalURL',
      url: directUrl.trim(),
      format: 'csv',
      ...(chartLabel.trim() && { label: chartLabel.trim() }),
      ...(sortRowsByXColumn && { sortRows: 'x' as const })
    };

    const finalConfig: ChartConfig = {
      ...chartConfig,
      title: chartTitle.trim() || undefined,
      subtitle: chartSubtitle.trim() || undefined,
      sources: workflowContext ? saveWorkflowChart({ ...chartConfig, sources: [{
        ...(chartConfig.sources?.[0] ?? {}),
        ...(chartLabel.trim() ? { label: chartLabel.trim() } : { label: undefined }),
        sortRows: sortRowsByXColumn ? 'x' : undefined,
      }, ...(chartConfig.sources?.slice(1) ?? [])] }).sources : [chartSource],
      ...(workflowContext && { x: chartConfig.x || 'date' }),
    };
    // CSV pie presentation stays on `pie`; only the agreed filter belongs to its trace.
    if (displayType === 'pie') {
      const filter = chartConfig.traces?.[0]?.filter;
      if (filter) {
        finalConfig.x = chartConfig.pie?.labels;
        finalConfig.traces = [{ type: 'pie', y: chartConfig.pie?.values, filter }];
      }
      else delete finalConfig.traces;
    }

    // Clear unsaved changes flag
    dispatch({
      type: 'SET_UNSAVED_FORM_CHANGES',
      payload: { hasChanges: false, description: null }
    });

    // Check if we're in edit mode
    if (editingChart && editingIndex !== undefined && onUpdateChart) {
      onUpdateChart(finalConfig, editingIndex);
      toast({
        title: "Chart Updated",
        description: "Chart configuration has been updated.",
      });
    } else {
      onAddChart(finalConfig);
      toast({
        title: "Chart Added",
        description: workflowContext ? "Chart has been added to the algorithm." : "Chart has been added to the layer.",
      });
    }
  };

  const handleCancel = () => {
    // Clear unsaved changes flag
    dispatch({
      type: 'SET_UNSAVED_FORM_CHANGES',
      payload: { hasChanges: false, description: null }
    });
    onCancel();
  };

  const handleCopySampleUrl = async () => {
    const url = directUrl.trim();
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: 'URL copied', description: 'Paste it into a browser tab to inspect the CSV.' });
    } catch {
      toast({ title: 'Copy failed', description: 'Could not copy the sample CSV URL.', variant: 'destructive' });
    }
  };

  const isEditing = editingChart !== undefined && editingIndex !== undefined;
  const displayType = getDisplayType();
  const hasUrl = directUrl.trim() !== '';
  const hasColumns = availableColumns.length > 0;
  const isPixelValuesReady = sourceType === 'pixelValues' && bandLabels.length > 0 && !bandLoading;
  const isFieldValuesMode = sourceType === 'fieldValues';
  const isTimeSeriesMode = sourceType === 'pixelTimeSeries';

  // Field Values preview: real values from sampled features (in memory only, never saved).
  const [fvDatasetIndex, setFvDatasetIndex] = useState(0);
  const [fvSample, setFvSample] = useState<FeatureSample | null>(null);
  const [fvLoading, setFvLoading] = useState(false);
  const [fvError, setFvError] = useState<string | null>(null);
  const [fvIndex, setFvIndex] = useState(0);
  const fvSource = vectorSources[fvDatasetIndex] ?? vectorSources[0];
  const fvUrl = isFieldValuesMode ? fvSource?.url : undefined;
  const fvFormat = fvSource?.format;
  useEffect(() => {
    if (!fvUrl || !fvFormat) { setFvSample(null); return; }
    const controller = new AbortController();
    setFvLoading(true); setFvError(null); setFvIndex(0);
    loadSampleFeatures(fvUrl, fvFormat, controller.signal)
      .then(r => { if (!controller.signal.aborted) setFvSample(r); })
      .catch(e => { if (!controller.signal.aborted) { setFvSample(null); setFvError(e?.message || 'unknown error'); } })
      .finally(() => { if (!controller.signal.aborted) setFvLoading(false); });
    return () => controller.abort();
  }, [fvUrl, fvFormat]);
  const fvFeature = fvSample?.features[fvIndex];
  const fvValues = useMemo(() => (fvFeature ? featureValues(fvFeature, inlineFields) : null), [fvFeature, inlineFields]);
  const isTimeSeriesReady = isTimeSeriesMode && canUseTimeSeries;
  const showExpressions = !isFieldValuesMode && displayType !== 'pie' && displayType !== 'histogram';
  const showErrorBarsTab = showExpressions && sourceType !== 'pixelValues' && !isTimeSeriesMode;
  const tsAliases = isTimeSeriesMode ? bandAliases(Math.max(tsBandCount, 1), tsBandNames) : [];
  const showConfig = !!workflowContext || hasUrl || isPixelValuesReady || isFieldValuesMode || isTimeSeriesReady;
  const showPreview = ((hasUrl || !!workflowContext) && hasColumns) || isPixelValuesReady || isFieldValuesMode || isTimeSeriesReady;
  const stylingTraceIndex = selectedTraceIndex !== null && chartConfig.traces?.[selectedTraceIndex]
    ? selectedTraceIndex
    : (chartConfig.traces?.length ? 0 : null);
  const selectedTrace = stylingTraceIndex !== null ? chartConfig.traces?.[stylingTraceIndex] : undefined;
  const errorBarStyleTrace = errorBarStyleIndex !== null && chartConfig.traces?.[errorBarStyleIndex]?.error_y
    ? chartConfig.traces[errorBarStyleIndex]
    : undefined;

  if (page === 1) {
    return (
      <Card className="border-0 shadow-none">
        <CardHeader>
          <CardTitle>{isEditing ? 'Edit Chart Source' : 'Add Chart Source'}</CardTitle>
          <CardDescription>Choose where the chart's data comes from.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
            {/* Source Type Selection */}
            <div className="space-y-4">
              <Label className="text-base font-medium">Data Source</Label>
              <div className="grid grid-cols-4 gap-4">
                <button
                  type="button"
                  onClick={() => pickSource(sourceType === 'service' ? 'service' : 'direct')}
                  className={`p-4 border rounded-lg text-center flex flex-col items-center transition-colors ${
                    sourceType === 'direct' || sourceType === 'service'
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/50'
                  }`}
                >
                  <Globe className="h-5 w-5 mb-2 text-primary" />
                  <div className="font-medium">CSV file(s)</div>
                  <div className="text-sm text-muted-foreground">
                    A CSV by URL or from a configured service
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => pickSource('pixelValues')}
                  className={`p-4 border rounded-lg text-center flex flex-col items-center transition-colors ${
                    sourceType === 'pixelValues'
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/50'
                  }`}
                >
                  <Activity className="h-5 w-5 mb-2 text-primary" />
                  <div className="font-medium">Pixel Values</div>
                  <div className="text-sm text-muted-foreground">
                    Spectral signature from COG bands
                  </div>
                </button>
                <button
                  type="button"
                  disabled={!canUseTimeSeries}
                  title={canUseTimeSeries ? undefined : 'Requires more than one COG dataset with timestamps on this layer'}
                  onClick={() => pickSource('pixelTimeSeries')}
                  className={`p-4 border rounded-lg text-center flex flex-col items-center transition-colors ${
                    !canUseTimeSeries
                      ? 'border-border opacity-50 cursor-not-allowed'
                      : sourceType === 'pixelTimeSeries'
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50'
                  }`}
                >
                  <TrendingUp className="h-5 w-5 mb-2 text-primary" />
                  <div className="font-medium">Pixel Time Series</div>
                  <div className="text-sm text-muted-foreground">
                    One band over time from a COG time series
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => pickSource('fieldValues')}
                  className={`p-4 border rounded-lg text-center flex flex-col items-center transition-colors ${
                    sourceType === 'fieldValues'
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/50'
                  }`}
                >
                  <ListTree className="h-5 w-5 mb-2 text-primary" />
                  <div className="font-medium">Field Values</div>
                  <div className="text-sm text-muted-foreground">
                    Charts from vector data fields
                  </div>
                </button>
              </div>
            </div>

          <div className="flex justify-end">
            <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="border-0 shadow-none">
        <CardContent className="p-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                {!workflowContext && <Button type="button" variant="ghost" size="sm" className="-ml-2" onClick={() => setPage(1)}>
                  <ArrowLeft className="h-4 w-4 mr-1" /> Back to chart types
                </Button>}
              </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList>
                <TabsTrigger value="title">Chart Title</TabsTrigger>
                <TabsTrigger value="data">Data Sources</TabsTrigger>
                {showExpressions && <TabsTrigger value="expressions">Expressions</TabsTrigger>}
                {showErrorBarsTab && <TabsTrigger value="errorbars">Error bars</TabsTrigger>}
                <TabsTrigger value="styling">Styling</TabsTrigger>
                <TabsTrigger value="options">Options</TabsTrigger>
                {displayType !== 'pie' && <TabsTrigger value="axes">Axes</TabsTrigger>}
                <TabsTrigger value="legend">Legend</TabsTrigger>
                <TabsTrigger value="advanced">Advanced</TabsTrigger>
              </TabsList>

              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,13fr)_minmax(0,11fr)] gap-6 mt-4">
                <div className="min-w-0 pr-2">
                  <TabsContent value="title" className="mt-0 space-y-4">
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="chartTitle">Main Title (optional)</Label>
                    <Input
                      id="chartTitle"
                      value={chartTitle}
                      onChange={(e) => setChartTitle(e.target.value)}
                      placeholder="Enter chart title"
                    />
                    <p className="text-xs text-muted-foreground">
                      Also used in drop down when multiple charts available
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="chartSubtitle">Sub-title (optional)</Label>
                    <Input
                      id="chartSubtitle"
                      value={chartSubtitle}
                      onChange={(e) => setChartSubtitle(e.target.value)}
                      placeholder="Enter chart sub-title"
                    />
                  </div>
                </div>
                  </TabsContent>

                  <TabsContent value="data" forceMount={workflowContext ? true : undefined} className={`mt-0 space-y-6 ${workflowContext ? "data-[state=inactive]:hidden" : ""}`}>
            {workflowContext && <WorkflowChartData context={workflowContext} onSample={handleWorkflowSample} />}
            {!workflowContext && (sourceType === 'direct' || sourceType === 'service') && (
              <div className="flex flex-col items-start gap-2">
                <Label>CSV source:</Label>
                <div className="inline-flex rounded-md border p-0.5 bg-muted/40">
                  {([
                    { value: 'direct', label: 'Direct URL', Icon: Globe },
                    { value: 'service', label: 'From Service', Icon: Database },
                    { value: 'lookup', label: 'Lookup URL', Icon: Link2 },
                  ] as const).map(({ value, label, Icon }) => (
                    <Button
                      key={value}
                      ref={value === 'direct' ? directUrlButtonRef : undefined}
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-pressed={value === 'service' ? undefined : csvMode === value}
                      onClick={() => {
                        setSourceType('direct');
                        if (value === 'lookup') {
                          if (csvMode !== 'lookup') setDirectUrl('');
                          setCsvMode('lookup');
                          return;
                        }
                        if (csvMode === 'lookup') setDirectUrl('');
                        setCsvMode('direct');
                        if (value === 'service') setServicePickerOpen(true);
                      }}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-sm rounded transition-colors ${
                        value === csvMode
                          ? 'bg-background shadow-sm font-medium text-foreground'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {label}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {/* URL Input - only for CSV-based sources */}
            {!workflowContext && csvMode === 'lookup' && sourceType === 'direct' && (
              <div className="space-y-3">
                {vectorSources.length === 0 ? (
                  <div className="flex items-center gap-2 p-4 border border-dashed rounded-lg text-sm text-muted-foreground">
                    <AlertTriangle className="h-4 w-4 text-destructive" />
                    This layer needs a vector dataset (GeoJSON or FlatGeobuf) whose features hold CSV URLs.
                  </div>
                ) : (
                  <>
                    {vectorSources.length > 1 && (
                      <div className="flex items-start gap-3">
                        <Label className="w-24 shrink-0 pt-2">Vector dataset:</Label>
                        <div className="min-w-0 flex-1 space-y-1">
                          <Select value={String(lookupDatasetIndex)} onValueChange={(v) => { setLookupDatasetIndex(Number(v)); setDirectUrl(''); }}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {vectorSources.map((src, i) => (
                                <SelectItem key={i} value={String(i)}>
                                  {src.url?.split('/').pop()?.split('?')[0] || `Dataset ${i + 1}`}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <p className="text-xs text-muted-foreground">Used to find the field and a sample feature for the preview.</p>
                        </div>
                      </div>
                    )}
                    <div className="flex items-start gap-3">
                      <Label className="w-24 shrink-0 pt-2 flex items-center gap-1">Field with URL:
                        <TooltipProvider delayDuration={400}><Tooltip><TooltipTrigger asChild><button type="button" aria-label="About Field with URL" className="text-muted-foreground hover:text-foreground"><HelpCircle className="h-3 w-3" /></button></TooltipTrigger><TooltipContent className="max-w-xs text-xs">In the Explorer, clicking a feature loads the CSV whose URL is in this field.</TooltipContent></Tooltip></TooltipProvider>
                      </Label>
                      <div className="min-w-0 flex-1 space-y-1">
                        {lookupLoading ? (
                          <div className="flex h-9 items-center gap-2 text-xs text-muted-foreground">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Reading features...
                          </div>
                        ) : lookupCandidates.length > 0 ? (
                          <Select value={lookupField} onValueChange={(v) => { setLookupField(v); setDirectUrl(''); }}>
                            <SelectTrigger><SelectValue placeholder="Select a field" /></SelectTrigger>
                            <SelectContent>
                              {lookupCandidates.map(c => (
                                <SelectItem key={c.name} value={c.name}>
                                  <span className="font-mono text-xs">{c.name}</span>
                                  {c.looksLikeUrl && <span className="ml-2 text-[10px] text-primary">URLs found</span>}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <Input value={lookupField} onChange={(e) => setLookupField(e.target.value)} placeholder="Property name" />
                        )}
                        {lookupError && (
                          <p className="text-xs text-destructive">{lookupError} You can type the field name instead.</p>
                        )}
                        {lookupField && !lookupLoading && lookupSampleUrls.length > 0 && directUrl && !showSamplePicker && (
                          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <span>
                              Previewing feature #{Math.max(1, lookupSampleUrls.indexOf(directUrl) + 1)} ·{' '}
                              <button type="button" className="text-primary hover:underline" onClick={() => setShowSamplePicker(true)}>Change sample</button>
                            </span>
                            <TooltipProvider delayDuration={400}><Tooltip><TooltipTrigger asChild><button type="button" aria-label="Copy sample CSV URL to clipboard" onClick={handleCopySampleUrl} className="text-muted-foreground hover:text-foreground"><Copy className="h-3 w-3" /></button></TooltipTrigger><TooltipContent className="max-w-xs text-xs">Copy the sample CSV URL to paste into a browser tab.</TooltipContent></Tooltip></TooltipProvider>
                          </p>
                        )}
                      </div>
                    </div>
                    {lookupField && !lookupLoading && (showSamplePicker || lookupSampleUrls.length === 0 || !directUrl) && (
                      <div className="flex items-start gap-3">
                        <Label htmlFor="url" className="w-24 shrink-0 pt-2 flex items-center gap-1">Sample CSV:
                        <TooltipProvider delayDuration={400}><Tooltip><TooltipTrigger asChild><button type="button" aria-label="About Sample CSV" className="text-muted-foreground hover:text-foreground"><HelpCircle className="h-3 w-3" /></button></TooltipTrigger><TooltipContent className="max-w-xs text-xs">Used to detect columns and draw the preview. It is not saved; each feature supplies its own.</TooltipContent></Tooltip></TooltipProvider>
                      </Label>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-1">
                            <div className="min-w-0 flex-1">
                              {lookupSampleUrls.length > 0 ? (
                                <Select value={directUrl} onValueChange={(v) => { setDirectUrl(v); setShowSamplePicker(false); }}>
                                  <SelectTrigger className="font-mono text-xs"><SelectValue placeholder="Pick a sample feature" /></SelectTrigger>
                                  <SelectContent>
                                    {lookupSampleUrls.map(u => (
                                      <SelectItem key={u} value={u} className="font-mono text-xs">{u}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              ) : (
                                <Input id="url" value={directUrl} onChange={(e) => setDirectUrl(e.target.value)} placeholder="https://example.com/UK.csv" />
                              )}
                            </div>
                            <TooltipProvider delayDuration={400}><Tooltip><TooltipTrigger asChild><Button type="button" variant="ghost" size="icon" aria-label="Copy sample CSV URL to clipboard" onClick={handleCopySampleUrl} className="h-9 w-9 shrink-0 text-muted-foreground hover:text-foreground"><Copy className="h-3.5 w-3.5" /></Button></TooltipTrigger><TooltipContent className="max-w-xs text-xs">Copy the sample CSV URL to paste into a browser tab.</TooltipContent></Tooltip></TooltipProvider>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {!workflowContext && csvMode !== 'lookup' && sourceType !== 'pixelValues' && sourceType !== 'fieldValues' && sourceType !== 'pixelTimeSeries' && (
              <div className="space-y-2">
                <Label htmlFor="url">CSV URL</Label>
                <Input
                  id="url"
                  value={directUrl}
                  onChange={(e) => setDirectUrl(e.target.value)}
                  placeholder="https://example.com/data.csv"
                />
                <p className="text-xs text-muted-foreground">
                  Enter the URL to your CSV data file
                </p>
              </div>
            )}

            {/* Pixel Time Series: band selector + summary */}
            {sourceType === 'pixelTimeSeries' && (
              <div className="space-y-4">
                {!canUseTimeSeries ? (
                  <div className="flex items-center gap-2 p-4 border border-dashed rounded-lg text-sm text-muted-foreground">
                    <AlertTriangle className="h-4 w-4 text-destructive" />
                    This layer needs more than one COG dataset with timestamps before a pixel time series can be charted.
                  </div>
                ) : (
                  <>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Tag className="h-4 w-4 text-muted-foreground" />
                        <Label>Band series</Label>
                        {tsBandLoading && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            Detecting bands...
                          </span>
                        )}
                      </div>
                      <TimeSeriesBandList config={chartConfig} bandCount={tsBandCount} bandNames={tsBandNames} onConfigChange={setChartConfig} />
                    </div>

                    <div className="p-3 rounded-md border bg-muted/30 text-sm">
                      <p className="font-medium">
                        {timeSeriesDates.length} dated dataset{timeSeriesDates.length !== 1 ? 's' : ''}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {timeSeriesDates[0]} to {timeSeriesDates[timeSeriesDates.length - 1]}
                      </p>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Pixel Values: COG source selector */}
            {sourceType === 'pixelValues' && (
              <div className="space-y-4">
                {cogSources.length === 0 ? (
                  <div className="flex items-center gap-2 p-4 border border-dashed rounded-lg text-sm text-muted-foreground">
                    <AlertTriangle className="h-4 w-4 text-destructive" />
                    No COG data sources are configured on this layer. Add a COG data source first.
                  </div>
                ) : cogSources.length > 1 ? (
                  <div className="space-y-2">
                    <Label>Sample Source</Label>
                    <Select
                      value={String(selectedCogIndex)}
                      onValueChange={(v) => setSelectedCogIndex(Number(v))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a COG source" />
                      </SelectTrigger>
                      <SelectContent>
                        {cogSources.map((src, i) => {
                          const label = src.url
                            ? src.url.split('/').pop()?.split('?')[0] || `Source ${i + 1}`
                            : `Source ${i + 1}`;
                          return (
                            <SelectItem key={i} value={String(i)}>
                              {label}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Choose which COG source to use for band detection and sample preview
                    </p>
                  </div>
                ) : (
                  <div className="text-sm text-muted-foreground">
                    Using: {cogSources[0]?.url?.split('/').pop()?.split('?')[0] || 'COG source'}
                  </div>
                )}

                {/* Band Label Editor */}
                {cogSources.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Tag className="h-4 w-4 text-muted-foreground" />
                      <Label>Band Labels (X-Axis)</Label>
                      {bandLoading && (
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Detecting bands...
                        </span>
                      )}
                    </div>
                    {!bandLoading && bandCount > 0 && (
                      <div className="flex items-center justify-between p-3 rounded-md border bg-muted/30">
                        <div>
                          <p className="text-sm font-medium">
                            {bandCount} band{bandCount !== 1 ? 's' : ''} detected
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Using band numbers as X-axis labels
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setBandLabelDialogOpen(true)}
                        >
                          <Settings2 className="h-3.5 w-3.5 mr-1.5" />
                          Customize Labels
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
                    {showConfig && !isTimeSeriesReady && !isPixelValuesReady && (
                      <div className="space-y-4">
                  {isFieldValuesMode ? (
                      <FieldValuesFieldList vectorSources={vectorSources} selected={inlineFields} onChange={setInlineFields} onDatasetChange={setFvDatasetIndex} />
                  ) : csvLoading ? (
                    <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                      <span className="h-6 w-6 border-2 border-primary border-t-transparent rounded-full animate-spin mb-2" />
                      <span className="text-sm">Fetching CSV data...</span>
                    </div>
                  ) : availableColumns.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                      <span className="text-sm">No columns found. Please check the CSV URL.</span>
                    </div>
                  ) : displayType === 'pie' ? (
                    <PieEditor
                      config={chartConfig}
                      columns={availableColumns}
                      numericColumns={numericColumns}
                      onConfigChange={setChartConfig}
                    />
                  ) : displayType === 'histogram' ? (
                    <HistogramEditor
                      config={chartConfig}
                      numericColumns={numericColumns}
                      onConfigChange={setChartConfig}
                    />
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 rounded-md border px-3 py-2">
                        <div>
                          <Label htmlFor="sort-rows-by-x" className="text-sm">Sort rows by X</Label>
                          <p className="text-xs text-muted-foreground">Order rows by the X column before plotting, useful when the file is not in date order.</p>
                        </div>
                        <Switch id="sort-rows-by-x" checked={sortRowsByXColumn} onCheckedChange={setSortRowsByXColumn} />
                      </div>
                      <CsvColumnPicker
                        config={chartConfig}
                        columns={availableColumns}
                        numericColumns={numericColumns}
                        onConfigChange={setChartConfig}
                      />
                    </div>
                  )}
                      </div>
                    )}
                  </TabsContent>

                  {showExpressions && (
                    <TabsContent value="expressions" className="mt-0 space-y-4">
                      {sourceType === 'pixelValues' ? (
                        <>
                        <SpectralSeriesToggle config={chartConfig} onConfigChange={setChartConfig} />
                        <ExpressionsEditor
                          config={chartConfig}
                          columns={['value', 'band']}
                          chips={['value', 'band']}
                          chipLabel="[value] is the pixel value, [band] the band number (from 1)"
                          placeholder="[value] * 1000"
                          presets={SPECTRAL_EXPRESSION_PRESETS}
                          intro={<>Transforms every sampled band value; use <span className="font-mono">[value]</span> with <span className="font-mono">+ − × ÷</span> and brackets.</>}
                          onConfigChange={setChartConfig}
                        />
                        </>
                      ) : isTimeSeriesMode ? (
                        <ExpressionsEditor
                          config={chartConfig}
                          columns={tsAliases.map(a => a.alias)}
                          chips={Array.from({ length: Math.max(tsBandCount, 1) }, (_, k) => bandExpressionName(k + 1, tsBandNames))}
                          chipLabel="Click a band to insert it ([4] also works)"
                          placeholder={`(${bandExpressionRef(3, tsBandNames)} + ${bandExpressionRef(4, tsBandNames)}) / (${bandExpressionRef(4, tsBandNames)} - ${bandExpressionRef(3, tsBandNames)})`}
                          presets={timeSeriesIndexPresets(Math.max(tsBandCount, 1), tsBandNames)}
                          intro={<>Combines bands at each date with <span className="font-mono">+ − × ÷</span> and brackets. The Explorer samples every referenced band from each dated dataset.</>}
                          onConfigChange={setChartConfig}
                        />
                      ) : (
                        <ExpressionsEditor config={chartConfig} columns={availableColumns} onConfigChange={setChartConfig} />
                      )}
                    </TabsContent>
                  )}

                  {showErrorBarsTab && (
                    <TabsContent value="errorbars" className="mt-0 space-y-4">
                      <ErrorBarsEditor config={chartConfig} columns={numericColumns} onConfigChange={setChartConfig} />
                    </TabsContent>
                  )}

                  <TabsContent value="styling" className="mt-0 space-y-4">
                    {!showConfig ? (
                      <p className="text-sm text-muted-foreground p-4 border border-dashed rounded-lg text-center">
                        Set up the data in Data Sources first.
                      </p>
                    ) : isFieldValuesMode ? (
                      <>
                        <ChartTypeSelector config={chartConfig} onChange={setChartConfig} restrictToPie />
                        <PieStyleEditor
                          config={chartConfig}
                          onChange={setChartConfig}
                          section="colors"
                          hasCategoryColors={!!matchCategoryColors(inlineFields, categories)}
                          fields={inlineFields}
                          categories={categories}
                        />
                      </>
                    ) : isTimeSeriesReady ? (
                    <>
                      <ChartTypeSelector
                        config={chartConfig}
                        onChange={setChartConfig}
                      />

                      {displayType === 'bar' && (
                        <BarLayoutControls config={chartConfig} onChange={setChartConfig} />
                      )}

                      {(chartConfig.traces?.length ?? 0) > 1 && (
                        <TraceStyleSelector traces={chartConfig.traces || []} selectedIndex={stylingTraceIndex} onSelect={setSelectedTraceIndex} />
                      )}
                      {selectedTrace && stylingTraceIndex !== null && (
                        <TraceEditor
                          hideLegendToggle
                          hideRemoveButton
                          trace={selectedTrace}
                          traceIndex={stylingTraceIndex}
                          columns={timeSeriesDates}
                          hideYColumn
                          onUpdate={(updatedTrace) => {
                            const newTraces = [...(chartConfig.traces || [])];
                            newTraces[stylingTraceIndex] = updatedTrace;
                            setChartConfig({ ...chartConfig, traces: newTraces });
                          }}
                          onRemove={() => {
                            const newTraces = [...(chartConfig.traces || [])];
                            newTraces.splice(stylingTraceIndex, 1);
                            setChartConfig({ ...chartConfig, traces: newTraces });
                            setSelectedTraceIndex(null);
                          }}
                        />
                      )}
                    </>
                    ) : isPixelValuesReady ? (
                    <>
                      {/* Simplified chart type selector for pixelValues - no pie/histogram */}
                      <ChartTypeSelector
                        config={chartConfig}
                        onChange={setChartConfig}
                      />

                      {displayType === 'bar' && (
                        <BarLayoutControls config={chartConfig} onChange={setChartConfig} />
                      )}

                      {/* Trace styling only - no column pickers needed */}
                      {(chartConfig.traces?.length ?? 0) > 1 && (
                        <TraceStyleSelector traces={chartConfig.traces || []} selectedIndex={stylingTraceIndex} onSelect={setSelectedTraceIndex} />
                      )}
                      {selectedTrace && stylingTraceIndex !== null && (
                        <TraceEditor
                          hideLegendToggle
                          hideRemoveButton
                          trace={selectedTrace}
                          traceIndex={stylingTraceIndex}
                          columns={bandLabels}
                          hideYColumn
                          onUpdate={(updatedTrace) => {
                            const newTraces = [...(chartConfig.traces || [])];
                            newTraces[stylingTraceIndex] = updatedTrace;
                            setChartConfig({ ...chartConfig, traces: newTraces });
                          }}
                          onRemove={() => {
                            const newTraces = [...(chartConfig.traces || [])];
                            newTraces.splice(stylingTraceIndex, 1);
                            setChartConfig({ ...chartConfig, traces: newTraces });
                            setSelectedTraceIndex(null);
                          }}
                        />
                      )}
                    </>
                    ) : (
                      <>
                        <ChartTypeSelector config={chartConfig} onChange={setChartConfig} />
                        {displayType === 'bar' && (
                          <BarLayoutControls config={chartConfig} onChange={setChartConfig} />
                        )}
                        {displayType !== 'pie' && displayType !== 'histogram' && (
                          (chartConfig.traces?.length ?? 0) === 0 ? (
                            <p className="text-sm text-muted-foreground p-4 border border-dashed rounded-lg text-center">
                              Switch on at least one column in Data Sources to style it here.
                            </p>
                          ) : (
                            <div className="space-y-3">
                              <div className="space-y-1">
                                <Label className="text-sm font-medium">Traces</Label>
                              </div>
                              <TraceStyleSelector
                                traces={chartConfig.traces || []}
                                selectedIndex={stylingTraceIndex}
                                onSelect={(i) => { setErrorBarStyleIndex(null); setSelectedTraceIndex(i); }}
                                showErrorBars
                                selectedErrorBarIndex={errorBarStyleTrace ? errorBarStyleIndex : null}
                                onSelectErrorBars={setErrorBarStyleIndex}
                              />
                              {errorBarStyleTrace && errorBarStyleIndex !== null && (
                                <>
                                  <p className="text-sm font-medium border-t pt-2">Error bars for <span className="font-mono text-xs">{String(errorBarStyleTrace.name || errorBarStyleTrace.y || `Trace ${errorBarStyleIndex + 1}`)}</span></p>
                                  <ErrorBarStyleEditor
                                    trace={errorBarStyleTrace}
                                    onUpdate={(t) => {
                                      const newTraces = [...(chartConfig.traces || [])];
                                      newTraces[errorBarStyleIndex] = t;
                                      setChartConfig({ ...chartConfig, traces: newTraces });
                                    }}
                                  />
                                </>
                              )}
                              {!errorBarStyleTrace && selectedTrace && stylingTraceIndex !== null && (
                                <div className="flex items-center justify-between gap-2 border-t pt-2">
                                  <p className="text-sm font-medium">Styling for <span className="font-mono text-xs">{String(selectedTrace.name || selectedTrace.y || `Trace ${stylingTraceIndex + 1}`)}</span></p>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    title="Remove this trace"
                                    onClick={() => {
                                      const newTraces = [...(chartConfig.traces || [])];
                                      newTraces.splice(stylingTraceIndex, 1);
                                      setChartConfig({ ...chartConfig, traces: newTraces });
                                      setSelectedTraceIndex(null);
                                    }}
                                    className="text-destructive h-7 w-7 p-0"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              )}
                              {!errorBarStyleTrace && selectedTrace && stylingTraceIndex !== null && (
                        <TraceEditor
                          hideLegendToggle
                          hideRemoveButton
                          trace={selectedTrace}
                          traceIndex={stylingTraceIndex}
                          columns={availableColumns}
                          hideYColumn={typeof selectedTrace.expression === 'string'}
                          onUpdate={(updatedTrace) => {
                            const newTraces = [...(chartConfig.traces || [])];
                            newTraces[stylingTraceIndex] = updatedTrace;
                            setChartConfig({ ...chartConfig, traces: newTraces });
                          }}
                          onRemove={() => {
                            const newTraces = [...(chartConfig.traces || [])];
                            newTraces.splice(stylingTraceIndex, 1);
                            setChartConfig({ ...chartConfig, traces: newTraces });
                            setSelectedTraceIndex(null);
                          }}
                        />
                              )}
                            </div>
                          )
                        )}
                      </>
                    )}
                  </TabsContent>

                  <TabsContent value="options" className="mt-0">
                    {!showConfig ? (
                      <p className="text-sm text-muted-foreground p-4 border border-dashed rounded-lg text-center">
                        Set up the data in Data Sources first.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {displayType === 'pie' ? (
                          <PieStyleEditor
                            config={chartConfig}
                            onChange={setChartConfig}
                            section="options"
                            hasCategoryColors={!!matchCategoryColors(inlineFields, categories)}
                          />
                        ) : isBarChart(chartConfig) && (
                          <BarOptionsEditor config={chartConfig} onChange={setChartConfig} />
                        )}
                        <TraceFilterEditor config={chartConfig} onChange={setChartConfig} />
                      </div>
                    )}
                  </TabsContent>

                  {displayType !== 'pie' && (
                  <TabsContent value="axes" className="mt-0">
                    {!showConfig ? (
                      <p className="text-sm text-muted-foreground p-4 border border-dashed rounded-lg text-center">
                        Set up the data in Data Sources first.
                      </p>
                    ) : (
                      <ChartSettingsPanel config={chartConfig} onChange={setChartConfig} section="axes" />
                    )}
                  </TabsContent>
                  )}

                  <TabsContent value="legend" className="mt-0">
                    {!showConfig ? (
                      <p className="text-sm text-muted-foreground p-4 border border-dashed rounded-lg text-center">
                        Set up the data in Data Sources first.
                      </p>
                    ) : (
                      <ChartSettingsPanel config={chartConfig} onChange={setChartConfig} section="legend" />
                    )}
                  </TabsContent>

                  <TabsContent value="advanced" className="mt-0 space-y-4">
                    {isTimeSeriesMode ? (
                      <TimeSeriesSamplingOptions value={tsSampling} onChange={setTsSampling} />
                    ) : (
                      <p className="text-sm text-muted-foreground p-4 border border-dashed rounded-lg text-center">
                        This chart type has no advanced settings.
                      </p>
                    )}
                  </TabsContent>
                </div>

                <div className="min-w-0 lg:sticky lg:top-0 self-start space-y-2">
                  <Label className="text-sm font-medium">Preview</Label>
                  {showPreview ? (
                  <div className="border rounded-lg p-4 bg-background">
                    {sampleLoading && isPixelValuesReady ? (
                      <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
                        <Loader2 className="h-6 w-6 animate-spin mb-2" />
                        <span className="text-sm">Fetching sample pixel data...</span>
                      </div>
                    ) : (
                      <>
                        <PlotlyChartViewer
                          config={{
                            ...chartConfig,
                            title: chartTitle || chartConfig.title,
                            subtitle: chartSubtitle || chartConfig.subtitle,
                            ...(sourceType === 'pixelValues' ? { sources: [{ type: 'pixelValues' as const }] } : {}),
                            ...(sourceType === 'fieldValues' ? { sources: [{ type: 'inline' as const, fields: inlineFields }] } : {}),
                            ...(sourceType === 'pixelTimeSeries' ? { sources: [{ type: 'pixelTimeSeries' as const }] } : {}),
                            ...(sourceType !== 'pixelValues' && sourceType !== 'fieldValues' && sourceType !== 'pixelTimeSeries'
                              ? { sources: [{ ...(chartConfig.sources?.[0] ?? { type: 'externalURL' as const }), sortRows: sortRowsByXColumn ? 'x' as const : undefined }] }
                              : {})
                          }}
                          data={parsedData}
                          sampleData={samplePixelValues || undefined}
                          sampleXLabels={isTimeSeriesReady ? (tsSample?.dates ?? timeSeriesDates) : undefined}
                          sampleSeries={isTimeSeriesReady ? tsSample?.values : undefined}
                          sampleBandNames={tsBandNames}
                          categories={categories}
                          inlineValues={isFieldValuesMode ? fvValues?.values : undefined}
                        />
                        {workflowContext && workflowSampleLabel && <p className="text-xs text-muted-foreground text-center mt-2">{workflowSampleLabel}</p>}
                        {isFieldValuesMode && fvUrl && (
                          <FeatureSampleNavigator index={fvIndex} count={fvSample?.features.length ?? 0} truncated={!!fvSample?.truncated}
                            label={featureLabel(fvFeature, fvIndex)} missing={fvValues?.missing ?? 0} loading={fvLoading} error={fvError} onChange={setFvIndex} />
                        )}
                        {isTimeSeriesReady && tsSampleProgress && (
                          <p className="text-xs text-muted-foreground text-center mt-1 italic">
                            Sampling {tsSampleProgress.done}/{tsSampleProgress.total} dates… preview shows placeholder values until done
                          </p>
                        )}
                        {isTimeSeriesReady && !tsSampleProgress && tsSample && (
                          <p className="text-xs text-muted-foreground text-center mt-1 italic">
                            Sample data from the centre pixel{tsSample.dates.length < timeSeriesDates.length ? ` on ${tsSample.dates.length} of ${timeSeriesDates.length} dates` : ''} — the Explorer samples the clicked location on every date
                          </p>
                        )}
                        {isTimeSeriesReady && !tsSampleProgress && !tsSample && (
                          <p className="text-xs text-destructive text-center mt-1">
                            Could not fetch sample pixel data. Preview shows placeholder values.
                          </p>
                        )}
                        {isPixelValuesReady && samplePixelValues && (
                          <p className="text-xs text-muted-foreground text-center mt-1 italic">
                            Sample data from center pixel — actual chart will use clicked location
                          </p>
                        )}
                        {isPixelValuesReady && !samplePixelValues && !sampleLoading && (
                          <p className="text-xs text-destructive text-center mt-1">
                            Could not fetch sample pixel data. Preview shows placeholder values.
                          </p>
                        )}
                      </>
                    )}
                  </div>
                  ) : (
                    <div className="flex items-center justify-center h-64 border border-dashed rounded-lg text-sm text-muted-foreground text-center p-4">
                      The preview appears once the data is set up in Data Sources.
                    </div>
                  )}
                </div>
              </div>
            </Tabs>

            <div className="flex justify-end gap-2 pt-4 border-t">
                <Button type="button" variant="outline" onClick={handleCancel}>
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
                <Button type="submit">
                  <Save className="h-4 w-4 mr-2" />
                  {isEditing ? 'Update Chart' : 'Add Chart'}
                </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Service picker: step 1 chooses the service, step 2 (below) browses it */}
      <ServicePickerDialog open={servicePickerOpen} onOpenChange={(open) => {
        setServicePickerOpen(open);
        if (!open) returnToDirectUrl();
      }}>
        <ServicePickerContent className="max-w-2xl max-h-[80vh] flex flex-col" onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (!selectedServiceForModal) directUrlButtonRef.current?.focus();
        }}>
          <ServicePickerHeader>
            <ServicePickerTitle>Select a service</ServicePickerTitle>
            <ServicePickerDescription>Choose a service, then pick a CSV file to fill in the CSV URL.</ServicePickerDescription>
          </ServicePickerHeader>
          <div className="overflow-y-auto pr-1 -mr-1">
            {services.length > 0 ? (
              <ServiceCardList services={services} onServiceSelect={handleServiceSelect} />
            ) : (
              <div className="text-sm text-muted-foreground p-4 border border-dashed rounded-lg text-center">
                No services configured. Add a service in the Services menu.
              </div>
            )}
          </div>
        </ServicePickerContent>
      </ServicePickerDialog>

      {/* Service Selection Modal */}
      {selectedServiceForModal && (
        <ServiceSelectionModal
          service={selectedServiceForModal}
          isOpen={showServiceModal}
          onClose={handleServiceModalClose}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            directUrlButtonRef.current?.focus();
          }}
          onSelect={handleServiceModalSelection}
          allowedFormats={['csv']}
          sourceContext="chart"
        />
      )}

      {/* Band Label Editor Dialog */}
      <BandLabelEditorDialog
        open={bandLabelDialogOpen}
        onOpenChange={setBandLabelDialogOpen}
        labels={bandLabels}
        onSave={setBandLabels}
      />

    </>
  );
}
