
import React, { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Copy, Trash2, Clock, Info, Edit, Layers, Tags } from 'lucide-react';
import { DataSourceItem as DataSourceItemType, TimeframeType, Service, DataSourceMeta, DataSourceLayout } from '@/types/config';
import { BandSelectorDialog } from './BandSelectorDialog';
import { BandNamesDialog } from './BandNamesDialog';
import { getBandNames } from '@/utils/charts/bandNames';
import { extractDisplayName, extractStacDisplayName, truncateDisplayName } from '@/utils/urlDisplay';
import { useToast } from '@/hooks/use-toast';
import { formatTimestampForTimeframe } from '@/utils/dateUtils';
import CogMetadataDialog from './CogMetadataDialog';
import FlatGeobufMetadataDialog from './FlatGeobufMetadataDialog';
import WmsWmtsMetadataDialog from './WmsWmtsMetadataDialog';
import { fetchCogHeaderMetadata } from '@/utils/cogMetadata';
import StacMetadataDialog from './StacMetadataDialog';

interface DataSourceItemProps {
  dataSource: DataSourceItemType;
  index: number;
  onRemove: (index: number) => void;
  onEdit?: (index: number) => void;
  showPosition?: boolean;
  showStatsLevel?: boolean;
  timeframe?: TimeframeType;
  onManageTimestamps?: () => void;
  services?: Service[];
  currentMeta?: DataSourceMeta;
  currentLayout?: DataSourceLayout;
  sourceName?: string;
  onUpdateMeta?: (updates: Partial<DataSourceMeta>) => void;
  onUpdateLayout?: (updates: Partial<DataSourceLayout>) => void;
  onUpdateBands?: (bands: number[], applyToAll: boolean) => void;
  onUpdateBandNames?: (names: string[] | undefined, applyToAll: boolean) => void;
  cogCount?: number;
}

const DataSourceItem = ({ 
  dataSource, 
  index, 
  onRemove,
  onEdit, 
  showPosition = false, 
  showStatsLevel = false,
  timeframe = 'None',
  onManageTimestamps,
  services = [],
  currentMeta,
  currentLayout,
  sourceName,
  onUpdateMeta,
  onUpdateLayout,
  onUpdateBands,
  onUpdateBandNames,
  cogCount = 0
}: DataSourceItemProps) => {
  const { toast } = useToast();
  const [showMetadataDialog, setShowMetadataDialog] = useState(false);
  const [showBandSelector, setShowBandSelector] = useState(false);
  const [showBandNames, setShowBandNames] = useState(false);
  const [showFlatGeobufDialog, setShowFlatGeobufDialog] = useState(false);
  const [showWmsWmtsDialog, setShowWmsWmtsDialog] = useState(false);
  const [showStacDialog, setShowStacDialog] = useState(false);
  const [cogBandCount, setCogBandCount] = useState<number | null>(null);
  const [cogBandLoading, setCogBandLoading] = useState(false);

  // Fetch COG band count from header metadata
  const isCog = dataSource.format?.toLowerCase() === 'cog';
  useEffect(() => {
    if (!isCog || !dataSource.url) return;
    let cancelled = false;
    setCogBandLoading(true);
    fetchCogHeaderMetadata(dataSource.url)
      .then((meta) => {
        if (!cancelled) {
          setCogBandCount(meta.samplesPerPixel ?? null);
        }
      })
      .catch(() => {
        if (!cancelled) setCogBandCount(null);
      })
      .finally(() => {
        if (!cancelled) setCogBandLoading(false);
      });
    return () => { cancelled = true; };
  }, [isCog, dataSource.url]);

  const handleCopyUrl = () => {
    if (dataSource.url) {
      navigator.clipboard.writeText(dataSource.url);
      toast({
        title: "URL Copied",
        description: "Data source URL copied to clipboard",
      });
    }
  };

  const getDisplayName = (truncate: boolean = true) => {
    const format = dataSource.format?.toLowerCase() || '';

    // STAC rows show the item ID (single item) or the collection's items path
    if (format === 'stac') {
      return extractStacDisplayName(dataSource.url || '', truncate);
    }

    // For web services, try to get the layers parameter
    if (['wms', 'wmts', 'wfs'].includes(format)) {
      if (dataSource.layers) {
        return truncate ? truncateDisplayName(dataSource.layers) : dataSource.layers;
      }
    }

    // For XYZ services, get the domain
    if (format === 'xyz' && dataSource.url) {
      try {
        const url = new URL(dataSource.url);
        return url.hostname;
      } catch (e) {
        // Fall back to extractDisplayName if URL parsing fails
      }
    }

    // For all other cases, use the existing utility
    return extractDisplayName(dataSource.url || '', dataSource.format || '', truncate);
  };

  const getZIndex = () => {
    return dataSource.zIndex || 0;
  };

  const getLevel = () => {
    return dataSource.level || 0;
  };

  const getPosition = () => {
    const position = dataSource.position;
    if (!position) return 'N/A';
    if (typeof position === 'string') return position;
    return 'N/A';
  };

  const hasZoomLevels = dataSource.minZoom !== undefined || dataSource.maxZoom !== undefined;
  const hasTimestamps = dataSource.timestamps && dataSource.timestamps.length > 0;
  const showTemporalInfo = timeframe !== 'None' && (hasTimestamps || onManageTimestamps);
  
  // Check if this data source uses TIME parameter (WMS/WMTS with temporal control but no timestamps)
  const isWmsOrWmts = dataSource.format?.toLowerCase() === 'wms' || dataSource.format?.toLowerCase() === 'wmts';
  const hasTimeParameter = isWmsOrWmts && timeframe !== 'None' && !hasTimestamps;

  return (
    <div className="flex items-center justify-between p-3 border border-gray-200 rounded-md bg-gray-50 overflow-hidden">
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <Badge variant="outline" className="text-xs flex-shrink-0">
          {dataSource.format?.toUpperCase() || 'UNKNOWN'}
        </Badge>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="text-sm font-medium truncate min-w-0 flex-1 cursor-help">
                {getDisplayName()}
              </span>
            </TooltipTrigger>
            <TooltipContent>
              <p className="max-w-xs break-all">{dataSource.url || getDisplayName(false)}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      <div className="flex items-center gap-1 flex-shrink-0 flex-wrap" aria-label="Dataset metadata">
        {/* Asset name badges for STAC sources */}
        {dataSource.format?.toLowerCase() === 'stac' && Array.isArray(dataSource.assets) && dataSource.assets.map((assetName) => {
          const assetFormat = dataSource.assetFormats?.[assetName];
          const label = assetFormat ? `${assetName} (${assetFormat})` : assetName;
          return (
            <TooltipProvider key={assetName}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Badge
                    variant="outline"
                    className="max-w-[12rem] flex-shrink-0 border-asset-badge-border bg-asset-badge text-xs text-asset-badge-foreground"
                  >
                    <span className="truncate">{label}</span>
                  </Badge>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="max-w-xs break-all">{assetFormat ? `${assetName} — ${assetFormat}` : assetName}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          );
        })}

        {/* Band count badge for COG files */}
        {isCog && cogBandLoading && (
          <span className="text-xs text-muted-foreground animate-pulse">bands…</span>
        )}
        {isCog && !cogBandLoading && cogBandCount !== null && cogBandCount > 1 && (
          <Badge variant="secondary" className="text-xs">
            {cogBandCount} bands
          </Badge>
        )}

        {/* Configured bands array badge or undefined warning */}
        {Array.isArray(dataSource.bands) && dataSource.bands.length > 0 ? (
          <Badge
            variant="secondary"
            className="text-xs cursor-pointer hover:bg-secondary/80 gap-1"
            onClick={() => setShowBandSelector(true)}
          >
            <Layers className="h-3 w-3" />
            Bands: {dataSource.bands.slice(0, 5).join(', ')}{dataSource.bands.length > 5 ? '…' : ''}
          </Badge>
        ) : isCog && !cogBandLoading && cogBandCount !== null && cogBandCount > 1 && (
          <Badge
            variant="outline"
            className="text-xs text-destructive border-destructive cursor-pointer hover:bg-destructive/10 gap-1"
            onClick={() => setShowBandSelector(true)}
          >
            <Layers className="h-3 w-3" />
            Bands: undefined
          </Badge>
        )}

        {/* Band names badge for COG files */}
        {isCog && !cogBandLoading && cogBandCount !== null && onUpdateBandNames && (
          <Badge
            variant="outline"
            className="text-xs cursor-pointer hover:bg-secondary/80 gap-1"
            onClick={() => setShowBandNames(true)}
            title="Edit band names used in chart expressions"
          >
            <Tags className="h-3 w-3" />
            {Array.isArray(dataSource.bandNames) && dataSource.bandNames.length > 0
              ? `Names: ${dataSource.bandNames.slice(0, 4).join(', ')}${dataSource.bandNames.length > 4 ? '…' : ''}`
              : 'Band names'}
          </Badge>
        )}

        {/* Info icon for COG files */}
        {isCog && dataSource.url && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setShowMetadataDialog(true)}
            className="h-6 w-6 p-0"
            title="View COG Metadata"
          >
            <Info className="h-3 w-3" />
          </Button>
        )}

        {/* Info icon for STAC sources */}
        {dataSource.format?.toLowerCase() === 'stac' && dataSource.url && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setShowStacDialog(true)}
            className="h-6 w-6 p-0"
            title="View STAC Metadata"
          >
            <Info className="h-3 w-3" />
          </Button>
        )}
        
        {/* Info icon for FlatGeobuf files */}
        {dataSource.format?.toLowerCase() === 'flatgeobuf' && dataSource.url && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setShowFlatGeobufDialog(true)}
            className="h-6 w-6 p-0"
            title="View FlatGeobuf Metadata"
          >
            <Info className="h-3 w-3" />
          </Button>
        )}
        
        {/* Info icon for WMS/WMTS layers */}
        {(dataSource.format?.toLowerCase() === 'wms' || dataSource.format?.toLowerCase() === 'wmts') && dataSource.url && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setShowWmsWmtsDialog(true)}
            className="h-6 w-6 p-0"
            title={`View ${dataSource.format.toUpperCase()} Capabilities`}
          >
            <Info className="h-3 w-3" />
          </Button>
        )}
        
        {/* Date pill for temporal layers */}
        {hasTimestamps && timeframe !== 'None' && dataSource.timestamps && dataSource.timestamps[0] && (
          <Badge variant="secondary" className="text-xs bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
            {formatTimestampForTimeframe(dataSource.timestamps[0], timeframe)}
          </Badge>
        )}
        
        {showStatsLevel && (
          <span className="text-xs text-gray-500">
            L: {getLevel()}
          </span>
        )}
        
        <span className="text-xs text-gray-500">
          Z: {getZIndex()}
        </span>
        
        {dataSource.opacity !== undefined && (
          <span className="text-xs text-gray-500">
            Opacity: {Math.round(dataSource.opacity * 100)}%
          </span>
        )}
        
        {/* TIME parameter badge for WMS/WMTS layers with temporal control but no timestamps */}
        {hasTimeParameter && (
          <Badge variant="secondary" className="text-xs bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
            TIME PARAM
          </Badge>
        )}
        
        {showPosition && (
          <Badge variant="secondary" className="text-xs">
            {getPosition()}
          </Badge>
        )}
        
        {hasZoomLevels && (
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <span>Zoom:</span>
            <span>
              {dataSource.minZoom !== undefined ? dataSource.minZoom : '∞'}-{dataSource.maxZoom !== undefined ? dataSource.maxZoom : '∞'}
            </span>
          </div>
        )}

        {showTemporalInfo && (
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <Clock className="h-3 w-3" />
            <span>
              {hasTimestamps 
                ? `${dataSource.timestamps!.length} timestamp${dataSource.timestamps!.length !== 1 ? 's' : ''}`
                : 'No timestamps'
              }
            </span>
          </div>
        )}
      </div>
      
      <div className="flex items-center gap-1 flex-shrink-0">
        {showTemporalInfo && onManageTimestamps && (
          <Button
            size="sm"
            variant="ghost"
            onClick={onManageTimestamps}
            className="h-8 w-8 p-0"
            title="Manage Timestamps"
          >
            <Clock className="h-3 w-3" />
          </Button>
        )}

        {dataSource.url && (
          <Button
            size="sm"
            variant="ghost"
            onClick={handleCopyUrl}
            className="h-8 w-8 p-0"
            title="Copy URL"
          >
            <Copy className="h-3 w-3" />
          </Button>
        )}

        {onEdit && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onEdit(index)}
            className="h-8 w-8 p-0"
            title="Edit Dataset"
          >
            <Edit className="h-3 w-3" />
          </Button>
        )}
        
        <Button
          size="sm"
          variant="ghost"
          onClick={() => onRemove(index)}
          className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
          title="Delete"
        >
          <Trash2 className="h-3 w-3" />
        </Button>
      </div>
      
      {/* COG Metadata Dialog */}
      {dataSource.format?.toLowerCase() === 'cog' && dataSource.url && (
        <CogMetadataDialog
          url={dataSource.url}
          filename={getDisplayName()}
          isOpen={showMetadataDialog}
          onClose={() => setShowMetadataDialog(false)}
          currentMeta={currentMeta}
          onUpdateMeta={onUpdateMeta}
        />
      )}
      
      {/* FlatGeobuf Metadata Dialog */}
      {dataSource.format?.toLowerCase() === 'flatgeobuf' && dataSource.url && (
        <FlatGeobufMetadataDialog
          url={dataSource.url}
          open={showFlatGeobufDialog}
          onOpenChange={setShowFlatGeobufDialog}
        />
      )}
      
      {/* WMS/WMTS Capabilities Dialog */}
      {(dataSource.format?.toLowerCase() === 'wms' || dataSource.format?.toLowerCase() === 'wmts') && dataSource.url && (
        <WmsWmtsMetadataDialog
          url={dataSource.url}
          format={dataSource.format.toLowerCase() as 'wms' | 'wmts'}
          layerName={dataSource.layers}
          isOpen={showWmsWmtsDialog}
          onClose={() => setShowWmsWmtsDialog(false)}
          sourceName={sourceName}
          currentLayout={currentLayout}
          onUpdateLayout={onUpdateLayout}
        />
      )}
      {dataSource.format?.toLowerCase() === 'stac' && dataSource.url && (
        <StacMetadataDialog dataSource={dataSource} open={showStacDialog} onOpenChange={setShowStacDialog} />
      )}
      {isCog && cogBandCount !== null && (
        <BandNamesDialog
          open={showBandNames}
          onOpenChange={setShowBandNames}
          bandCount={cogBandCount}
          initialNames={getBandNames(dataSource)}
          cogCount={cogCount}
          onSave={(names, applyToAll) => onUpdateBandNames?.(names, applyToAll)}
        />
      )}
      {/* Band Selector Dialog */}
      {isCog && cogBandCount !== null && cogBandCount > 1 && (
        <BandSelectorDialog
          open={showBandSelector}
          onOpenChange={setShowBandSelector}
          cogBandCount={cogBandCount}
          currentBands={Array.isArray(dataSource.bands) ? dataSource.bands : []}
          onSave={(bands, applyToAll) => onUpdateBands?.(bands, applyToAll)}
          cogCount={cogCount}
        />
      )}
    </div>
  );
};

export default DataSourceItem;
