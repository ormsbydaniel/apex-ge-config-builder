import { useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { WorkflowItem } from '@/types/dataSource';
import type { ChartConfig } from '@/types/chart';
import { duplicateChartConfig } from '@/utils/charts/duplicateChart';

interface UseWorkflowActionsProps {
  config: { workflows?: WorkflowItem[] };
  dispatch: (action: any) => void;
}

/**
 * Top-level workflow CRUD. Each handler dispatches a single UPDATE_WORKFLOWS
 * action carrying the next array (Core memory: merge updates into a single
 * dispatch to prevent race conditions).
 */
export const useWorkflowActions = ({ config, dispatch }: UseWorkflowActionsProps) => {
  const { toast } = useToast();

  const list = (): WorkflowItem[] => config.workflows ?? [];

  const addWorkflow = useCallback((workflow: WorkflowItem) => {
    const next = [...list(), workflow];
    dispatch({ type: 'UPDATE_WORKFLOWS', payload: next });
    toast({
      title: 'Algorithm added',
      description: workflow.serviceId || 'New algorithm',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.workflows, dispatch, toast]);

  const updateWorkflow = useCallback((index: number, workflow: WorkflowItem) => {
    const current = list();
    if (index < 0 || index >= current.length) return;
    const next = current.map((w, i) => (i === index ? workflow : w));
    dispatch({ type: 'UPDATE_WORKFLOWS', payload: next });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.workflows, dispatch]);

  const removeWorkflow = useCallback((index: number) => {
    const current = list();
    if (index < 0 || index >= current.length) return;
    const removed = current[index];
    const next = current.filter((_, i) => i !== index);
    dispatch({ type: 'UPDATE_WORKFLOWS', payload: next });
    toast({
      title: 'Algorithm removed',
      description: removed.serviceId || `Algorithm ${index + 1}`,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.workflows, dispatch, toast]);

  const duplicateWorkflow = useCallback((index: number) => {
    const current = list();
    if (index < 0 || index >= current.length) return;
    const original = current[index];
    const copy: WorkflowItem = JSON.parse(JSON.stringify(original));
    if (copy.serviceId) copy.serviceId = `${copy.serviceId}_copy`;
    const next = [
      ...current.slice(0, index + 1),
      copy,
      ...current.slice(index + 1),
    ];
    dispatch({ type: 'UPDATE_WORKFLOWS', payload: next });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.workflows, dispatch]);

  const moveWorkflow = useCallback((fromIndex: number, toIndex: number) => {
    const current = list();
    if (
      fromIndex < 0 || fromIndex >= current.length ||
      toIndex < 0 || toIndex >= current.length ||
      fromIndex === toIndex
    ) return;
    const next = [...current];
    const [item] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, item);
    dispatch({ type: 'UPDATE_WORKFLOWS', payload: next });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.workflows, dispatch]);

  // An empty list would disable the Explorer's default chart, so removing the last custom chart drops the key.
  const withCharts = (item: any, charts: ChartConfig[]) => {
    if (charts.length) return { ...item, charts };
    const { charts: _c, ...rest } = item;
    return rest;
  };
  const changeCharts = useCallback((workflowIndex: number, change: (charts: ChartConfig[]) => ChartConfig[]) => {
    const workflow = config.workflows?.[workflowIndex];
    if (!workflow) return;
    const next = (config.workflows ?? []).map((item, index) => index === workflowIndex
      ? withCharts(item, change(item.charts ?? [])) : item);
    dispatch({ type: 'UPDATE_WORKFLOWS', payload: next });
  }, [config.workflows, dispatch]);

  const addWorkflowChart = (workflowIndex: number, chart: ChartConfig) => changeCharts(workflowIndex, charts => [...charts, chart]);
  const updateWorkflowChart = (workflowIndex: number, chartIndex: number, chart: ChartConfig) => {
    if (!config.workflows?.[workflowIndex]?.charts?.[chartIndex]) return;
    changeCharts(workflowIndex, charts => charts.map((item, index) => index === chartIndex ? chart : item));
  };
  const removeWorkflowChart = (workflowIndex: number, chartIndex: number) => {
    if (!config.workflows?.[workflowIndex]?.charts?.[chartIndex]) return;
    changeCharts(workflowIndex, charts => charts.filter((_, index) => index !== chartIndex));
    toast({ title: 'Chart removed' });
  };
  const duplicateWorkflowChart = (workflowIndex: number, chartIndex: number) => {
    const original = config.workflows?.[workflowIndex]?.charts?.[chartIndex];
    if (!original) return;
    changeCharts(workflowIndex, charts => [...charts.slice(0, chartIndex + 1), duplicateChartConfig(original, chartIndex), ...charts.slice(chartIndex + 1)]);
    toast({ title: 'Chart duplicated' });
  };

  return {
    workflows: list(),
    addWorkflowChart,
    updateWorkflowChart,
    removeWorkflowChart,
    duplicateWorkflowChart,
    addWorkflow,
    updateWorkflow,
    removeWorkflow,
    duplicateWorkflow,
    moveWorkflow,
  };
};
