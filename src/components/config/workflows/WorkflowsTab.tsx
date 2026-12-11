// NOTE: "Workflow" in code === "Algorithm" in the UI. Internal symbols and the
// persisted `workflows` config key are kept for backwards compatibility with
// existing config JSON. Rename UI labels only.
import { useState } from 'react';
import type { ChartConfig } from '@/types/chart';
import { ChartSourceForm } from '@/components/layers/components/ChartSourceForm';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useConfig } from '@/contexts/ConfigContext';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Workflow as WorkflowIcon } from 'lucide-react';
import { WorkflowItem } from '@/types/dataSource';
import { Service } from '@/types/config';
import SortableWorkflowCard from './SortableWorkflowCard';
import { WorkflowFormDialog } from './dialogs/WorkflowFormDialog';
import WorkflowJsonEditorDialog from './dialogs/WorkflowJsonEditorDialog';
import CatalogueBrowserDialog from './dialogs/CatalogueBrowserDialog';
import type { MappedWorkflowFields } from '@/lib/catalogue/types';
import { resolveProviderUrl, getCachedEntries } from '@/lib/catalogue/apexCatalogue';

interface WorkflowsTabProps {
  workflows: WorkflowItem[];
  addWorkflowChart: (workflowIndex: number, chart: ChartConfig) => void;
  updateWorkflowChart: (workflowIndex: number, chartIndex: number, chart: ChartConfig) => void;
  removeWorkflowChart: (workflowIndex: number, chartIndex: number) => void;
  duplicateWorkflowChart: (workflowIndex: number, chartIndex: number) => void;
  services: Service[];
  addWorkflow: (workflow: WorkflowItem) => void;
  updateWorkflow: (index: number, workflow: WorkflowItem) => void;
  removeWorkflow: (index: number) => void;
  duplicateWorkflow: (index: number) => void;
  moveWorkflow: (fromIndex: number, toIndex: number) => void;
}

export const WorkflowsTab = ({
  workflows,
  addWorkflowChart,
  updateWorkflowChart,
  removeWorkflowChart,
  duplicateWorkflowChart,
  services,
  addWorkflow,
  updateWorkflow,
  removeWorkflow,
  duplicateWorkflow,
  moveWorkflow,
}: WorkflowsTabProps) => {
  const { dispatch } = useConfig();
  const [chartSelection, setChartSelection] = useState<{ workflowIndex: number; chartIndex?: number } | null>(null);
  const chartWorkflow = chartSelection ? workflows[chartSelection.workflowIndex] : undefined;
  const closeChart = () => {
    setChartSelection(null);
    dispatch({ type: 'SET_UNSAVED_FORM_CHANGES', payload: { hasChanges: false, description: null } });
  };
  const [catalogueOpen, setCatalogueOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [prefill, setPrefill] = useState<Partial<WorkflowItem> | null>(null);
  const [cataloguePrefill, setCataloguePrefill] = useState<
    { description?: string; provider?: string; providerUrl?: string; title?: string } | null
  >(null);
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [jsonIndex, setJsonIndex] = useState<number | null>(null);
  const editing = editIndex !== null ? workflows[editIndex] : null;
  const jsonEditing = jsonIndex !== null ? workflows[jsonIndex] : null;

  const handleCatalogueSelect = async (fields: MappedWorkflowFields) => {
    const seed: Partial<WorkflowItem> = {
      serviceId: fields.serviceId,
      serviceProvider: fields.serviceProvider,
      ...(fields.serviceTitle && { serviceTitle: fields.serviceTitle }),
      ...(fields.serviceDetails && { serviceDetails: fields.serviceDetails }),
    };
    setPrefill(seed);
    setCataloguePrefill({
      description: fields.description,
      provider: fields.providerLabel ?? fields.serviceProvider,
      title: fields.serviceTitle,
    });
    setCatalogueOpen(false);
    setAddOpen(true);

    // Resolve provider attribution URL asynchronously and patch in when available.
    const entry = getCachedEntries()?.find(
      (e) => e.provider === fields.serviceProvider && (e.record.id === fields.serviceId || e.algorithmId === fields.serviceId),
    );
    if (entry) {
      const providerUrl = await resolveProviderUrl(entry);
      if (providerUrl) {
        setCataloguePrefill((prev) =>
          prev ? { ...prev, providerUrl } : { providerUrl },
        );
      }
    }
  };

  const handleSkipCatalogue = () => {
    setPrefill(null);
    setCataloguePrefill(null);
    setCatalogueOpen(false);
    setAddOpen(true);
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const ids = workflows.map((w, i) => `wf-${w.serviceId ?? 'unnamed'}-${i}`);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    // Use moveWorkflow which expects from/to; arrayMove logic mirrors that.
    void arrayMove;
    moveWorkflow(from, to);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2">
            <WorkflowIcon className="h-5 w-5" />
            Algorithms
            <span className="text-sm font-normal text-muted-foreground">
              ({workflows.length})
            </span>
          </CardTitle>
        </div>
        <Button onClick={() => setCatalogueOpen(true)} size="sm">
          <Plus className="h-4 w-4 mr-2" />
          Add Algorithm
        </Button>
      </CardHeader>
      <div className="mx-6 mb-2 p-3 bg-blue-50 border border-blue-200 rounded-md text-sm text-blue-800">
        Algorithm execution is supported in Geospatial Explorer version 4 and above
      </div>
      <CardContent className="space-y-2">
        {workflows.length === 0 ? (
          <div className="border border-dashed rounded-md py-10 text-center text-sm text-muted-foreground">
            <WorkflowIcon className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="mb-3">No algorithms yet</p>
            <Button onClick={() => setCatalogueOpen(true)} variant="outline" size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Add Algorithm
            </Button>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={ids} strategy={verticalListSortingStrategy}>
              {workflows.map((workflow, index) => (
                <SortableWorkflowCard
                  key={ids[index]}
                  id={ids[index]}
                  workflow={workflow}
                  index={index}
                  isFirst={index === 0}
                  isLast={index === workflows.length - 1}
                  onEdit={() => setEditIndex(index)}
                  onEditJson={() => setJsonIndex(index)}
                  onDuplicate={() => duplicateWorkflow(index)}
                  onRemove={() => removeWorkflow(index)}
                  onMoveUp={() => moveWorkflow(index, index - 1)}
                  onMoveDown={() => moveWorkflow(index, index + 1)}
                  onMoveToTop={() => moveWorkflow(index, 0)}
                  onMoveToBottom={() => moveWorkflow(index, workflows.length - 1)}
                  onUpdate={(wf) => updateWorkflow(index, wf)}
                  onAddChart={() => setChartSelection({ workflowIndex: index })}
                  onEditChart={(chartIndex) => setChartSelection({ workflowIndex: index, chartIndex })}
                  onRemoveChart={(chartIndex) => removeWorkflowChart(index, chartIndex)}
                  onDuplicateChart={(chartIndex) => duplicateWorkflowChart(index, chartIndex)}
                />
              ))}
            </SortableContext>
          </DndContext>
        )}
      </CardContent>

      <Dialog open={!!chartWorkflow} onOpenChange={open => { if (!open) closeChart(); }}>
        <DialogContent className="max-w-[95vw] w-[1400px] min-h-[min(716px,90vh)] max-h-[90vh] overflow-y-auto flex flex-col">
          <DialogHeader>
            <DialogTitle>{chartSelection?.chartIndex !== undefined ? 'Edit Chart' : 'Add Chart'} · {chartWorkflow?.serviceTitle || chartWorkflow?.serviceId}</DialogTitle>
            <DialogDescription className="sr-only">Algorithm result chart settings</DialogDescription>
          </DialogHeader>
          {chartWorkflow && chartSelection && <ChartSourceForm
            services={services} workflowContext={chartWorkflow}
            editingChart={chartSelection.chartIndex !== undefined ? chartWorkflow.charts?.[chartSelection.chartIndex] : undefined}
            editingIndex={chartSelection.chartIndex}
            onCancel={closeChart}
            onAddChart={chart => { addWorkflowChart(chartSelection.workflowIndex, chart); closeChart(); }}
            onUpdateChart={(chart, chartIndex) => { updateWorkflowChart(chartSelection.workflowIndex, chartIndex, chart); closeChart(); }}
          />}
        </DialogContent>
      </Dialog>

      <CatalogueBrowserDialog
        open={catalogueOpen}
        onOpenChange={setCatalogueOpen}
        onSelect={handleCatalogueSelect}
        onSkip={handleSkipCatalogue}
      />

      <WorkflowFormDialog
        open={addOpen}
        onOpenChange={(open) => {
          setAddOpen(open);
          if (!open) {
            setPrefill(null);
            setCataloguePrefill(null);
          }
        }}
        title="Review workflow"
        services={services}
        prefill={prefill}
        cataloguePrefill={cataloguePrefill}
        onSave={(wf) => addWorkflow(wf)}
      />



      <WorkflowFormDialog
        open={editIndex !== null}
        onOpenChange={(open) => { if (!open) setEditIndex(null); }}
        title="Edit Workflow"
        initial={editing}
        services={services}
        onSave={(wf) => {
          if (editIndex !== null) updateWorkflow(editIndex, wf);
          setEditIndex(null);
        }}
      />

      {jsonEditing && (
        <WorkflowJsonEditorDialog
          isOpen={jsonIndex !== null}
          onClose={() => setJsonIndex(null)}
          workflow={jsonEditing}
          onSave={(wf) => {
            if (jsonIndex !== null) updateWorkflow(jsonIndex, wf);
            setJsonIndex(null);
          }}
        />
      )}
    </Card>
  );
};

export default WorkflowsTab;
