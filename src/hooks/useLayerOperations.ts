import { useState, useCallback, useMemo } from 'react';
import { useToast } from '@/hooks/use-toast';
import { DataSource, DataSourceItem, LayerType, isDataSourceItemArray, TimeframeType } from '@/types/config';
import { ChartConfig } from '@/types/chart';
import { duplicateChartConfig } from '@/utils/charts/duplicateChart';
import { createLayerActionHandlers } from '@/utils/layerActions';
import { PositionValue, getDefaultPosition, isValidPosition, requiresPosition } from '@/utils/positionUtils';
import { cloneDonorLayer } from '@/utils/donorImport';
import { uniqueId } from '@/utils/idHelpers';
import { TemporalSuggestion } from '@/utils/timeDimension';
import { CatalogueStyleSuggestion } from '@/utils/catalogueLegend';
import { DataSourceMeta } from '@/types/layer';



// Layer type management
export type LayerTypeOption = 'standard' | 'swipe' | 'mirror' | 'spotlight';

// Consolidated state interface
interface LayerOperationsState {
  // Form management
  showLayerForm: boolean;
  selectedLayerType: LayerType | null;
  editingLayerIndex: number | null;
  defaultInterfaceGroup?: string;
  defaultSubinterfaceGroup?: string;
  
  // Layer type management  
  selectedLayerTypeOption: LayerTypeOption;
  
  // Position management
  isPositionModalOpen: boolean;
  editingDataSourceIndex: number | null;
}

// Props interface
interface UseLayerOperationsProps {
  config: { sources: DataSource[] };
  dispatch: (action: any) => void;
  initialLayer?: DataSource;
  onLayerTypeChange?: (layerType: LayerTypeOption) => void;
  dataSources?: DataSourceItem[];
  onDataSourcesChange?: (dataSources: DataSourceItem[]) => void;
  selectedLayerIndex?: number | null;
  handleLayerCreated?: (groupName: string, layerIndex: number) => void;
  handleDataSourceComplete?: () => void;
  handleConstraintComplete?: () => void;
  // External state setters (optional - if not provided, will use internal state)
  setShowLayerForm?: (show: boolean) => void;
  setSelectedLayerType?: (type: LayerType | null) => void;
  setEditingLayerIndex?: (index: number | null) => void;
  setDefaultInterfaceGroup?: (group: string | undefined) => void;
  setDefaultSubinterfaceGroup?: (subGroup: string | undefined) => void;
}

export const useLayerOperations = ({
  config,
  dispatch,
  initialLayer,
  onLayerTypeChange,
  dataSources = [],
  onDataSourcesChange = () => {},
  selectedLayerIndex = null,
  handleLayerCreated = () => {},
  handleDataSourceComplete = () => {},
  handleConstraintComplete = () => {},
  // External state setters
  setShowLayerForm: externalSetShowLayerForm,
  setSelectedLayerType: externalSetSelectedLayerType,
  setEditingLayerIndex: externalSetEditingLayerIndex,
  setDefaultInterfaceGroup: externalSetDefaultInterfaceGroup,
  setDefaultSubinterfaceGroup: externalSetDefaultSubinterfaceGroup
}: UseLayerOperationsProps) => {
  const { toast } = useToast();

  // Determine initial layer type from existing layer
  const getInitialLayerType = (): LayerTypeOption => {
    if (!initialLayer) return 'standard';
    
    if ((initialLayer as any).isSwipeLayer) return 'swipe';
    if ((initialLayer as any).isMirrorLayer) return 'mirror';
    if ((initialLayer as any).isSpotlightLayer) return 'spotlight';
    
    return 'standard';
  };

  // Consolidated state
  const [state, setState] = useState<LayerOperationsState>({
    showLayerForm: false,
    selectedLayerType: null,
    editingLayerIndex: null,
    defaultInterfaceGroup: undefined,
    defaultSubinterfaceGroup: undefined,
    selectedLayerTypeOption: getInitialLayerType(),
    isPositionModalOpen: false,
    editingDataSourceIndex: null
  });

  // === LAYER MANAGEMENT ===
  
  const addLayer = useCallback((layer: DataSource) => {
    // Ensure new layers always get a unique id (auto-derived from name if
    // the caller didn't provide one — e.g. legacy code paths).
    const takenIds = new Set<string>(
      (config.sources || []).map((s: any) => s?.id).filter((v: any): v is string => typeof v === 'string' && v.length > 0),
    );
    const withId: DataSource = layer.id && !takenIds.has(layer.id)
      ? layer
      : { ...layer, id: uniqueId(layer.id || layer.name || 'layer', takenIds) };

    dispatch({ type: 'ADD_SOURCE', payload: withId });
    setState(prev => ({
      ...prev,
      showLayerForm: false,
      selectedLayerType: null,
      defaultInterfaceGroup: undefined,
      defaultSubinterfaceGroup: undefined
    }));
  }, [config.sources, dispatch]);

  const removeLayer = useCallback((index: number) => {
    dispatch({ type: 'REMOVE_SOURCE', payload: index });
  }, [dispatch]);

  const updateLayer = useCallback((index: number, layer: DataSource) => {
    const updatedSources = [...config.sources];
    updatedSources[index] = layer;
    dispatch({ type: 'UPDATE_SOURCES', payload: updatedSources });
  }, [config.sources, dispatch]);

  const moveLayer = useCallback((fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    
    const newSources = [...config.sources];
    const [movedLayer] = newSources.splice(fromIndex, 1);
    newSources.splice(toIndex, 0, movedLayer);
    
    dispatch({ type: 'UPDATE_SOURCES', payload: newSources });
    
    toast({
      title: "Layer Moved",
      description: "Layer order has been updated.",
    });
  }, [config.sources, dispatch, toast]);

  const moveLayerToTop = useCallback((layerIndex: number, groupIndices: number[]) => {
    if (groupIndices.length === 0) return;
    
    const firstIndexInGroup = Math.min(...groupIndices);
    if (layerIndex === firstIndexInGroup) return;
    
    moveLayer(layerIndex, firstIndexInGroup);
  }, [moveLayer]);

  const moveLayerToBottom = useCallback((layerIndex: number, groupIndices: number[]) => {
    if (groupIndices.length === 0) return;
    
    const lastIndexInGroup = Math.max(...groupIndices);
    if (layerIndex === lastIndexInGroup) return;
    
    moveLayer(layerIndex, lastIndexInGroup);
  }, [moveLayer]);

  // === FORM MANAGEMENT ===
  // Use external setters if provided, otherwise use internal state

  const setShowLayerForm = useCallback((show: boolean) => {
    if (externalSetShowLayerForm) {
      externalSetShowLayerForm(show);
    } else {
      setState(prev => ({ ...prev, showLayerForm: show }));
    }
  }, [externalSetShowLayerForm]);

  const setSelectedLayerType = useCallback((type: LayerType | null) => {
    if (externalSetSelectedLayerType) {
      externalSetSelectedLayerType(type);
    } else {
      setState(prev => ({ ...prev, selectedLayerType: type }));
    }
  }, [externalSetSelectedLayerType]);

  const setEditingLayerIndex = useCallback((index: number | null) => {
    if (externalSetEditingLayerIndex) {
      externalSetEditingLayerIndex(index);
    } else {
      setState(prev => ({ ...prev, editingLayerIndex: index }));
    }
  }, [externalSetEditingLayerIndex]);

  const setDefaultInterfaceGroup = useCallback((group: string | undefined) => {
    if (externalSetDefaultInterfaceGroup) {
      externalSetDefaultInterfaceGroup(group);
    } else {
      setState(prev => ({ ...prev, defaultInterfaceGroup: group }));
    }
  }, [externalSetDefaultInterfaceGroup]);

  const setDefaultSubinterfaceGroup = useCallback((subGroup: string | undefined) => {
    if (externalSetDefaultSubinterfaceGroup) {
      externalSetDefaultSubinterfaceGroup(subGroup);
    } else {
      setState(prev => ({ ...prev, defaultSubinterfaceGroup: subGroup }));
    }
  }, [externalSetDefaultSubinterfaceGroup]);

  const handleLayerTypeSelect = useCallback((type: LayerType) => {
    setSelectedLayerType(type);
  }, [setSelectedLayerType]);

  const handleCancelLayerForm = useCallback(() => {
    setShowLayerForm(false);
    setSelectedLayerType(null);
    setEditingLayerIndex(null);
    setDefaultInterfaceGroup(undefined);
    setDefaultSubinterfaceGroup(undefined);
  }, [setShowLayerForm, setSelectedLayerType, setEditingLayerIndex, setDefaultInterfaceGroup, setDefaultSubinterfaceGroup]);

  // === DONOR LAYER IMPORT ===
  const [donorPickerOpen, setDonorPickerOpen] = useState(false);
  const [importTargetGroup, setImportTargetGroup] = useState<string | undefined>(undefined);
  const [importTargetSubGroup, setImportTargetSubGroup] = useState<string | undefined>(undefined);

  const handleImportLayer = useCallback(() => {
    setImportTargetGroup(state.defaultInterfaceGroup);
    setImportTargetSubGroup(state.defaultSubinterfaceGroup);
    // Close the layer-type selector screen so the dialog isn't competing with it.
    setShowLayerForm(false);
    setSelectedLayerType(null);
    setDefaultInterfaceGroup(undefined);
    setDefaultSubinterfaceGroup(undefined);
    setDonorPickerOpen(true);
  }, [
    state.defaultInterfaceGroup,
    state.defaultSubinterfaceGroup,
    setShowLayerForm,
    setSelectedLayerType,
    setDefaultInterfaceGroup,
    setDefaultSubinterfaceGroup,
  ]);

  const handleApplyDonorImport = useCallback(
    (layers: any[]) => {
      if (!Array.isArray(layers) || layers.length === 0) return;
      const existingNames = new Set<string>(
        (config.sources || []).map((s: any) => s?.name).filter((n): n is string => typeof n === 'string'),
      );
      const existingIds = new Set<string>(
        (config.sources || []).map((s: any) => s?.id).filter((v): v is string => typeof v === 'string' && v.length > 0),
      );
      let added = 0;
      for (const donor of layers) {
        const cloned = cloneDonorLayer(donor, {
          interfaceGroup: importTargetGroup,
          subinterfaceGroup: importTargetSubGroup,
          existingNames,
          existingIds,
        });
        dispatch({ type: 'ADD_SOURCE', payload: cloned });
        added += 1;
      }
      toast({
        title: `Imported ${added} layer${added === 1 ? '' : 's'}`,
        description: importTargetSubGroup
          ? `Added to ${importTargetGroup} / ${importTargetSubGroup}.`
          : importTargetGroup
            ? `Added to ${importTargetGroup}.`
            : undefined,
      });
    },
    [config.sources, dispatch, importTargetGroup, importTargetSubGroup, toast],
  );

  // === LAYER TYPE MANAGEMENT ===

  const handleLayerTypeChange = useCallback((newType: LayerTypeOption) => {
    setState(prev => ({ ...prev, selectedLayerTypeOption: newType }));
    onLayerTypeChange?.(newType);
  }, [onLayerTypeChange]);

  const getLayerTypeFlags = useCallback((layerType: LayerTypeOption) => {
    const flags: Record<string, boolean> = {};
    
    // Remove all layer type flags first
    delete flags.isSwipeLayer;
    delete flags.isMirrorLayer;
    delete flags.isSpotlightLayer;
    
    // Set the appropriate flag
    switch (layerType) {
      case 'swipe':
        flags.isSwipeLayer = true;
        break;
      case 'mirror':
        flags.isMirrorLayer = true;
        break;
      case 'spotlight':
        flags.isSpotlightLayer = true;
        break;
      // 'standard' type has no special flags
    }
    
    return flags;
  }, []);

  const isComparisonLayerType = useCallback((layerType: LayerTypeOption): boolean => {
    return ['swipe', 'mirror', 'spotlight'].includes(layerType);
  }, []);

  // === POSITION MANAGEMENT ===

  const updateDataSourcePosition = useCallback((index: number, position: PositionValue) => {
    if (!isValidPosition(state.selectedLayerTypeOption, position)) {
      console.warn(`Invalid position ${position} for layer type ${state.selectedLayerTypeOption}`);
      return;
    }

    const updatedDataSources = [...dataSources];
    updatedDataSources[index] = {
      ...updatedDataSources[index],
      position
    };
    
    onDataSourcesChange(updatedDataSources);
  }, [state.selectedLayerTypeOption, dataSources, onDataSourcesChange]);

  const openPositionEditor = useCallback((dataSourceIndex: number) => {
    setState(prev => ({
      ...prev,
      editingDataSourceIndex: dataSourceIndex,
      isPositionModalOpen: true
    }));
  }, []);

  const closePositionEditor = useCallback(() => {
    setState(prev => ({
      ...prev,
      isPositionModalOpen: false,
      editingDataSourceIndex: null
    }));
  }, []);

  const ensureDataSourcesHavePositions = useCallback(() => {
    if (!requiresPosition(state.selectedLayerTypeOption)) {
      // Remove positions for standard layers
      const updatedDataSources = dataSources.map(ds => {
        const { position, ...rest } = ds as any;
        return rest;
      });
      onDataSourcesChange(updatedDataSources);
      return [];
    }

    const defaultPosition = getDefaultPosition(state.selectedLayerTypeOption);
    const dataSourcesNeedingPositions: number[] = [];

    const updatedDataSources = dataSources.map((ds, index) => {
      const currentPosition = (ds as any).position;
      
      if (!currentPosition || !isValidPosition(state.selectedLayerTypeOption, currentPosition)) {
        dataSourcesNeedingPositions.push(index);
        return {
          ...ds,
          position: defaultPosition
        };
      }
      
      return ds;
    });

    if (dataSourcesNeedingPositions.length > 0) {
      onDataSourcesChange(updatedDataSources);
    }

    return dataSourcesNeedingPositions;
  }, [state.selectedLayerTypeOption, dataSources, onDataSourcesChange]);

  const removePositionsFromDataSources = useCallback(() => {
    const updatedDataSources = dataSources.map(ds => {
      const { position, ...rest } = ds as any;
      return rest;
    });
    onDataSourcesChange(updatedDataSources);
  }, [dataSources, onDataSourcesChange]);

  // === DATA SOURCE ACTIONS ===

  const handleDataSourceAdded = useCallback((dataSource: any | any[]) => {
    if (selectedLayerIndex !== null) {
      const layer = config.sources[selectedLayerIndex];
      if (isDataSourceItemArray(layer.data)) {
        // Handle both single data source and array of data sources
        const dataSourcesToAdd = Array.isArray(dataSource) ? dataSource : [dataSource];

        // Extract transient temporal suggestion from WMS/WMTS capabilities and
        // apply it to the layer card when it doesn't already have a timeframe.
        let layerUpdate: Partial<DataSource> = {};
        for (const item of dataSourcesToAdd) {
          const suggestion = item?.__temporalSuggestion as TemporalSuggestion | undefined;
          if (suggestion && (!layer.timeframe || layer.timeframe === 'None')) {
            layerUpdate.timeframe = suggestion.timeframe;
            if (suggestion.defaultTimestamp && layer.defaultTimestamp === undefined) {
              layerUpdate.defaultTimestamp = suggestion.defaultTimestamp;
            }
            break;
          }
        }

        // Apply catalogue legend styling to the layer meta when it has none yet.
        const existingMeta: Partial<DataSourceMeta> = (layer.meta || {}) as Partial<DataSourceMeta>;
        if (!existingMeta.categories?.length && !existingMeta.colormaps?.length) {
          for (const item of dataSourcesToAdd) {
            const style = item?.__styleSuggestion as CatalogueStyleSuggestion | undefined;
            if (!style) continue;
            const metaUpdate: Record<string, unknown> = {};
            if (style.kind === 'categories' && style.categories.length > 0) {
              metaUpdate.categories = style.categories;
            } else if (style.kind === 'colormap') {
              metaUpdate.colormaps = [style.colormap];
            } else if (style.kind === 'gradient') {
              metaUpdate.min = style.min;
              metaUpdate.max = style.max;
              metaUpdate.startColor = style.startColor;
              metaUpdate.endColor = style.endColor;
            } else if (style.kind === 'legendImage') {
              // No faithful translation exists — use the official legend graphic.
              const layout = (layer.layout || {}) as DataSource['layout'];
              const layerCard = (layout?.layerCard || {}) as NonNullable<DataSource['layout']>['layerCard'];
              if (!layerCard?.legend) {
                layerUpdate.layout = {
                  ...layout,
                  layerCard: { ...layerCard, legend: { type: 'image', url: style.url } },
                } as DataSource['layout'];
              }
            }
            if (style.units && !existingMeta.units) {
              metaUpdate.units = style.units;
            }
            if (Object.keys(metaUpdate).length > 0) {
              layerUpdate.meta = { ...existingMeta, ...metaUpdate } as DataSource['meta'];
            }
            break;
          }
        }

        // Remove the transient suggestions from the persisted data sources.
        const sanitizedDataSources = dataSourcesToAdd.map((item) => {
          const { __temporalSuggestion, __styleSuggestion, ...rest } = item;
          return rest;
        });


        const updatedLayer = {
          ...layer,
          ...layerUpdate,
          data: [...layer.data, ...sanitizedDataSources]
        };
        updateLayer(selectedLayerIndex, updatedLayer);

        const groupName = layer.layout?.interfaceGroup || 'ungrouped';
        handleLayerCreated(groupName, selectedLayerIndex);
      }
    }
    handleDataSourceComplete();
  }, [selectedLayerIndex, config.sources, updateLayer, handleLayerCreated, handleDataSourceComplete]);

  const handleStatisticsLayerAdded = useCallback((statisticsItem: any | any[]) => {
    if (selectedLayerIndex !== null) {
      const layer = config.sources[selectedLayerIndex];
      // Handle both single and array of statistics items
      const itemsToAdd = Array.isArray(statisticsItem) ? statisticsItem : [statisticsItem];
      const updatedLayer = {
        ...layer,
        statistics: [...(layer.statistics || []), ...itemsToAdd]
      };
      updateLayer(selectedLayerIndex, updatedLayer);
      
      const groupName = layer.layout?.interfaceGroup || 'ungrouped';
      handleLayerCreated(groupName, selectedLayerIndex);
    }
    handleDataSourceComplete();
  }, [selectedLayerIndex, config.sources, updateLayer, handleLayerCreated, handleDataSourceComplete]);

  const handleConstraintSourceAdded = useCallback((constraintItem: any | any[]) => {
    if (selectedLayerIndex !== null) {
      const layer = config.sources[selectedLayerIndex];
      const existingConstraints = layer.constraints || [];
      
      // Calculate next bandIndex: start at 2, or max + 1
      const nextBandIndex = existingConstraints.length > 0 
        ? Math.max(...existingConstraints.map(c => c.bandIndex || 1)) + 1 
        : 2;
      
      // Handle both single and array of constraint items
      const itemsToAdd = Array.isArray(constraintItem) ? constraintItem : [constraintItem];
      
      // Add bandIndex to items that don't have one (new constraints)
      const itemsWithBandIndex = itemsToAdd.map((item, index) => ({
        ...item,
        bandIndex: item.bandIndex !== undefined ? item.bandIndex : nextBandIndex + index
      }));
      
      const updatedLayer = {
        ...layer,
        constraints: [...existingConstraints, ...itemsWithBandIndex]
      };
      updateLayer(selectedLayerIndex, updatedLayer);
      
      const groupName = layer.layout?.interfaceGroup || 'ungrouped';
      handleLayerCreated(groupName, selectedLayerIndex);
    }
    handleConstraintComplete();
  }, [selectedLayerIndex, config.sources, updateLayer, handleLayerCreated, handleConstraintComplete]);

  const handleUpdateConstraintSource = useCallback((constraintItem: any, layerIndex: number, constraintIndex: number) => {
    const layer = config.sources[layerIndex];
    if (!layer) return;
    
    const updatedConstraints = [...(layer.constraints || [])];
    updatedConstraints[constraintIndex] = constraintItem;
    
    const updatedLayer = {
      ...layer,
      constraints: updatedConstraints
    };
    
    updateLayer(layerIndex, updatedLayer);
    
    const groupName = layer.layout?.interfaceGroup || 'ungrouped';
    handleLayerCreated(groupName, layerIndex);
    
    handleConstraintComplete();
  }, [config.sources, updateLayer, handleLayerCreated, handleConstraintComplete]);

  const handleEditConstraintSource = useCallback((layerIndex: number, constraintIndex: number) => {
    // This will be overridden by composition layer to include expansion
  }, []);

  const handleUpdateDataSource = useCallback((dataSourceItem: any, layerIndex: number, dataSourceIndex: number) => {
    const layer = config.sources[layerIndex];
    if (!layer) return;
    
    const updatedData = [...(layer.data || [])];
    updatedData[dataSourceIndex] = dataSourceItem;
    
    const updatedLayer = {
      ...layer,
      data: updatedData
    };
    
    updateLayer(layerIndex, updatedLayer);
    
    const groupName = layer.layout?.interfaceGroup || 'ungrouped';
    handleLayerCreated(groupName, layerIndex);
    
    handleDataSourceComplete();
  }, [config.sources, updateLayer, handleLayerCreated, handleDataSourceComplete]);

  const handleEditDataSource = useCallback((layerIndex: number, dataSourceIndex: number) => {
    // This will be overridden by composition layer to include expansion
  }, []);

  const handleStartConstraintForm = useCallback((layerIndex: number) => {
    // This will be overridden by the composition layer if needed
  }, []);

  const handleCancelConstraintForm = useCallback(() => {
    handleDataSourceComplete();
  }, [handleDataSourceComplete]);

  // === CHART OPERATIONS ===

  const addChart = useCallback((layerIndex: number, chart: ChartConfig) => {
    const layer = config.sources[layerIndex];
    if (!layer) return;
    
    const updatedLayer = {
      ...layer,
      charts: [...(layer.charts || []), chart]
    };
    updateLayer(layerIndex, updatedLayer);
    
    toast({
      title: "Chart Added",
      description: "Chart has been added to the layer.",
    });
  }, [config.sources, updateLayer, toast]);

  const removeChart = useCallback((layerIndex: number, chartIndex: number) => {
    const layer = config.sources[layerIndex];
    if (!layer || !layer.charts) return;
    
    const updatedCharts = [...layer.charts];
    updatedCharts.splice(chartIndex, 1);
    
    const updatedLayer = {
      ...layer,
      charts: updatedCharts
    };
    updateLayer(layerIndex, updatedLayer);
    
    toast({
      title: "Chart Removed",
      description: "Chart has been removed from the layer.",
    });
  }, [config.sources, updateLayer, toast]);

  const duplicateChart = useCallback((layerIndex: number, chartIndex: number) => {
    const layer = config.sources[layerIndex];
    const original = layer?.charts?.[chartIndex];
    if (!layer || !original) return;
    const copy = duplicateChartConfig(original, chartIndex);
    const updatedCharts = [...layer.charts!];
    updatedCharts.splice(chartIndex + 1, 0, copy);
    updateLayer(layerIndex, { ...layer, charts: updatedCharts });
    toast({
      title: "Chart Duplicated",
      description: `"${copy.title}" has been added below the original.`,
    });
  }, [config.sources, updateLayer, toast]);

  const updateChart = useCallback((layerIndex: number, chartIndex: number, chart: ChartConfig) => {
    const layer = config.sources[layerIndex];
    if (!layer || !layer.charts) return;
    
    const updatedCharts = [...layer.charts];
    updatedCharts[chartIndex] = chart;
    
    const updatedLayer = {
      ...layer,
      charts: updatedCharts
    };
    updateLayer(layerIndex, updatedLayer);
    
    toast({
      title: "Chart Updated",
      description: "Chart configuration has been updated.",
    });
  }, [config.sources, updateLayer, toast]);

  // === LAYER ACTIONS ===

  const layerActionHandlers = useMemo(() => {
    return createLayerActionHandlers(
      config,
      updateLayer,
      addLayer,
      setEditingLayerIndex,
      setSelectedLayerType,
      setShowLayerForm
    );
  }, [config, updateLayer, addLayer, setEditingLayerIndex, setSelectedLayerType, setShowLayerForm]);

  // === CONFIG UPDATES ===

  const updateConfig = useCallback((updates: { interfaceGroups?: string[]; sources?: DataSource[]; services?: any[] }) => {
    if (updates.interfaceGroups) {
      dispatch({ type: 'UPDATE_INTERFACE_GROUPS', payload: updates.interfaceGroups });
    }
    if (updates.sources) {
      dispatch({ type: 'UPDATE_SOURCES', payload: updates.sources });
    }
  }, [dispatch]);

  const result = {
    // State
    ...state,
    
    // Layer management
    addLayer,
    removeLayer,
    updateLayer,
    moveLayer,
    moveLayerToTop,
    moveLayerToBottom,
    updateConfig,
    
    // Form management
    setShowLayerForm,
    setSelectedLayerType,
    setEditingLayerIndex,
    setDefaultInterfaceGroup,
    setDefaultSubinterfaceGroup,
    handleLayerTypeSelect,
    handleCancelLayerForm,
    handleImportLayer,
    handleApplyDonorImport,
    donorPickerOpen,
    setDonorPickerOpen,
    importTargetGroup,
    importTargetSubGroup,

    // Layer type management
    handleLayerTypeChange,
    getLayerTypeFlags,
    isComparisonLayerType,
    
    // Position management
    updateDataSourcePosition,
    openPositionEditor,
    closePositionEditor,
    ensureDataSourcesHavePositions,
    removePositionsFromDataSources,
    
    // Data source actions
    handleDataSourceAdded,
    handleStatisticsLayerAdded,
    handleConstraintSourceAdded,
    handleUpdateConstraintSource,
    handleEditConstraintSource,
    handleUpdateDataSource,
    handleEditDataSource,
    handleStartConstraintForm,
    handleCancelConstraintForm,
    
    // Chart operations
    addChart,
    removeChart,
    duplicateChart,
    updateChart,
    
    // Layer actions (from utility)
    ...layerActionHandlers
  };
  
  return result;
};