import React, { useEffect } from 'react';
import { CardContent } from '@/components/ui/card';
import { DataSource, isDataSourceItemArray, Service, DataSourceMeta, DataSourceLayout, DataSourceItem } from '@/types/config';
import { useConfig } from '@/contexts/ConfigContext';
import { useLayersTabContext } from '@/contexts/LayersTabContext';
import { useToast } from '@/hooks/use-toast';
import { Database } from 'lucide-react';
import LayerMetadata from './LayerMetadata';
import SwipeLayerConfig from './SwipeLayerConfig';
import LayerControlsDisplay from './LayerControlsDisplay';
import LayerDescriptionAttributionDisplay from './LayerDescriptionAttributionDisplay';
import LayerFieldsDisplay from './LayerFieldsDisplay';
import LayerDataVisualisationSection from './LayerDataVisualisationSection';
import LayerLegendSection from './LayerLegendSection';
import { LayerCardTabs } from './LayerCardTabs';
import { isVectorDataSource } from '@/utils/stacAssetFormat';

interface LayerCardContentProps {
  source: DataSource;
  onAddDataSource?: () => void;
  onRemoveDataSource: (dataSourceIndex: number) => void;
  onRemoveStatisticsSource?: (statsIndex: number) => void;
  onEditDataSource?: (dataIndex: number) => void;
  onEditStatisticsSource?: (statsIndex: number) => void;
  onAddStatisticsSource?: () => void;
  onAddConstraintSource?: (layerIndex: number) => void;
  onRemoveConstraintSource?: (constraintIndex: number) => void;
  onEditConstraintSource?: (constraintIndex: number) => void;
  onMoveConstraintUp?: (constraintIndex: number) => void;
  onMoveConstraintDown?: (constraintIndex: number) => void;
  onMoveConstraintToTop?: (constraintIndex: number) => void;
  onMoveConstraintToBottom?: (constraintIndex: number) => void;
  // Chart operations
  onAddChart?: () => void;
  onRemoveChart?: (chartIndex: number) => void;
  onDuplicateChart?: (chartIndex: number) => void;
  onEditChart?: (chartIndex: number) => void;
}

const LayerCardContent = ({
  source,
  onAddDataSource,
  onRemoveDataSource,
  onRemoveStatisticsSource,
  onEditDataSource,
  onEditStatisticsSource,
  onAddStatisticsSource,
  onAddConstraintSource,
  onRemoveConstraintSource,
  onEditConstraintSource,
  onMoveConstraintUp,
  onMoveConstraintDown,
  onMoveConstraintToTop,
  onMoveConstraintToBottom,
  onAddChart,
  onRemoveChart,
  onDuplicateChart,
  onEditChart
}: LayerCardContentProps) => {
  const { config, dispatch } = useConfig();
  const { toast } = useToast();
  const { focusTabAfterForm, onClearFocusTabAfterForm } = useLayersTabContext();
  const isSwipeLayer = source.meta?.swipeConfig !== undefined;

  // Find the index of this source in the config
  const sourceIndex = config.sources.findIndex(s => s.name === source.name);

  // One-shot tab focus (e.g. open Statistics after adding a statistics source)
  const focusTab = focusTabAfterForm && focusTabAfterForm.layerIndex === sourceIndex
    ? focusTabAfterForm.tab
    : undefined;

  useEffect(() => {
    if (focusTab) {
      onClearFocusTabAfterForm?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const vectorSources = isDataSourceItemArray(source.data)
    ? source.data.filter((item: DataSourceItem) => item.format && isVectorDataSource(item))
    : [];

  // Handler to update meta fields
  const handleUpdateMeta = (updates: Partial<DataSourceMeta>) => {
    if (sourceIndex === -1) return;

    const updatedSource = {
      ...source,
      meta: {
        ...source.meta,
        ...updates
      }
    };

    dispatch({
      type: 'UPDATE_SOURCE',
      payload: {
        index: sourceIndex,
        source: updatedSource
      }
    });

    const updateKeys = Object.keys(updates);
    toast({
      title: "Layer Updated",
      description: `Successfully updated ${updateKeys.join(', ')}`,
    });
  };

  // Handler to update layout fields
  const handleUpdateLayout = (updates: Partial<DataSourceLayout>) => {
    if (sourceIndex === -1) return;

    const updatedSource = {
      ...source,
      layout: {
        ...source.layout,
        ...updates
      }
    };

    dispatch({
      type: 'UPDATE_SOURCE',
      payload: {
        index: sourceIndex,
        source: updatedSource
      }
    });

    toast({
      title: "Layout Updated",
      description: "Legend configuration has been updated successfully",
    });
  };

  // Combined handler for atomic layout + meta updates (avoids race conditions)
  const handleUpdateLayoutAndMeta = (layoutUpdates: Partial<DataSourceLayout>, metaUpdates: Partial<DataSourceMeta>) => {
    if (sourceIndex === -1) return;

    const updatedSource = {
      ...source,
      layout: {
        ...source.layout,
        ...layoutUpdates
      },
      meta: {
        ...source.meta,
        ...metaUpdates
      }
    };

    dispatch({
      type: 'UPDATE_SOURCE',
      payload: {
        index: sourceIndex,
        source: updatedSource
      }
    });

    toast({
      title: "Layer Updated",
      description: "Legend and units updated successfully",
    });
  };

  const handleUpdateDataBandNames = (dataIndex: number, names: string[] | undefined, applyToAll: boolean) => {
    if (sourceIndex === -1 || !isDataSourceItemArray(source.data)) return;
    const updatedData = source.data.map((item: DataSourceItem, idx: number) => {
      const isCog = item.format?.toLowerCase() === 'cog';
      if (idx !== dataIndex && !(applyToAll && isCog)) return item;
      const { bandNames: _old, ...rest } = item;
      return names ? { ...rest, bandNames: names } : rest;
    });
    dispatch({ type: 'UPDATE_SOURCE', payload: { index: sourceIndex, source: { ...source, data: updatedData } } });
    toast({
      title: "Band names updated",
      description: applyToAll ? "Band names applied to all COG sources in this layer" : "Band names updated for this data source",
    });
  };

  const handleUpdateDataBands = (dataIndex: number, bands: number[], applyToAll: boolean) => {
    if (sourceIndex === -1 || !isDataSourceItemArray(source.data)) return;

    const updatedData = source.data.map((item: DataSourceItem, idx: number) => {
      const isTarget = idx === dataIndex;
      const isCog = item.format?.toLowerCase() === 'cog';
      if (isTarget || (applyToAll && isCog)) {
        return { ...item, bands: bands.length > 0 ? bands : undefined };
      }
      return item;
    });

    dispatch({
      type: 'UPDATE_SOURCE',
      payload: {
        index: sourceIndex,
        source: { ...source, data: updatedData }
      }
    });

    toast({
      title: "Bands Updated",
      description: applyToAll
        ? `Band selection applied to all COG sources in this layer`
        : `Band selection updated for this data source`,
    });
  };

  return (
    <CardContent className="space-y-4 pl-[46px]">
      <LayerMetadata source={source} />
      
      {/* Description & Attribution Display */}
      <LayerDescriptionAttributionDisplay source={source} onUpdateMeta={handleUpdateMeta} />

      {/* Data Visualisation: Categories, Colormaps, RGB Composites, Gradient */}
      <LayerDataVisualisationSection
        source={source}
        onUpdateMeta={handleUpdateMeta}
        onUpdateDataSources={(updatedData) => {
          if (sourceIndex === -1) return;
          dispatch({
            type: 'UPDATE_SOURCE',
            payload: {
              index: sourceIndex,
              source: { ...source, data: updatedData }
            }
          });
          toast({
            title: "Layer Updated",
            description: "RGB composite settings updated across data sources",
          });
        }}
      />

      {/* Legend */}
      <LayerLegendSection source={source} onUpdateLayout={handleUpdateLayout} onUpdateMeta={handleUpdateMeta} onUpdateLayoutAndMeta={handleUpdateLayoutAndMeta} />

      {/* Fields - Vector layer attribute configuration */}
      {vectorSources.length > 0 && (
        <LayerFieldsDisplay
          fields={source.meta?.fields || {}}
          onUpdate={(fields) => handleUpdateMeta({ fields })}
          dataSources={source.data}
        />
      )}

      {/* Controls Display */}
      <LayerControlsDisplay
        source={source}
        onSave={(layoutUpdates, sourceFieldUpdates) => {
          if (sourceIndex === -1) return;
          const updatedSource = {
            ...source,
            ...sourceFieldUpdates,
            layout: {
              ...source.layout,
              ...layoutUpdates,
            },
          };
          dispatch({ type: 'UPDATE_SOURCE', payload: { index: sourceIndex, source: updatedSource } });
          toast({ title: "Controls Updated", description: "Layer controls have been updated successfully" });
        }}
      />

      {/* Data Sources Section - only show for non-swipe layers */}
      {!isSwipeLayer && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-muted-foreground" />
            <h4 className="text-sm font-medium text-foreground">Data Sources</h4>
          </div>
          <div className="ml-6">
          <LayerCardTabs
          source={source}
          initialTab={focusTab}
          services={(config.services || []) as Service[]}
          layerIndex={sourceIndex}
          onUpdateMeta={handleUpdateMeta}
          onUpdateLayout={handleUpdateLayout}
          onUpdateDataBands={handleUpdateDataBands}
          onUpdateDataBandNames={handleUpdateDataBandNames}
          onAddDataSource={() => onAddDataSource?.()}
          onAddStatisticsSource={onAddStatisticsSource}
          onAddConstraintSource={onAddConstraintSource}
          onRemoveDataSource={(_, dataIndex) => onRemoveDataSource(dataIndex)}
          onRemoveStatisticsSource={(_, statsIndex) => onRemoveStatisticsSource?.(statsIndex)}
          onRemoveConstraintSource={(_, constraintIndex) => onRemoveConstraintSource?.(constraintIndex)}
          onEditDataSource={(_, dataIndex) => onEditDataSource?.(dataIndex)}
          onEditStatisticsSource={(_, statsIndex) => onEditStatisticsSource?.(statsIndex)}
          onEditConstraintSource={(_, constraintIndex) => onEditConstraintSource?.(constraintIndex)}
          onMoveConstraintUp={(_, constraintIndex) => onMoveConstraintUp?.(constraintIndex)}
          onMoveConstraintDown={(_, constraintIndex) => onMoveConstraintDown?.(constraintIndex)}
          onMoveConstraintToTop={(_, constraintIndex) => onMoveConstraintToTop?.(constraintIndex)}
          onMoveConstraintToBottom={(_, constraintIndex) => onMoveConstraintToBottom?.(constraintIndex)}
          onReorderDataSource={() => {}}
          onReorderStatisticsSource={() => {}}
          onAddChart={() => onAddChart?.()}
          onRemoveChart={(_, chartIndex) => onRemoveChart?.(chartIndex)}
          onDuplicateChart={onDuplicateChart ? (_, chartIndex) => onDuplicateChart(chartIndex) : undefined}
          onEditChart={(_, chartIndex) => onEditChart?.(chartIndex)}
          />
          </div>
        </div>
      )}

      {/* Show swipe configuration for swipe layers */}
      {isSwipeLayer && <SwipeLayerConfig source={source} />}
    </CardContent>
  );
};

export default LayerCardContent;
