import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ChartTypeGallery } from './ChartTypeGallery';
import { ChartSourceChoiceContext } from './chartSourceContext';
import { sourceLabel, type ChartSourceKind } from '@/utils/charts/chartTypeRecipes';

interface ChartEditorModalProps {
  open: boolean;
  isEditing: boolean;
  /** Called when the user dismisses the modal (Escape / close button) and confirms discarding. */
  onCancel: () => void;
  children: React.ReactNode;
}

/**
 * Two-page landscape modal: page 1 shows data source cards, page 2 hosts the
 * chart editor (children). Editing opens straight on page 2. Shared by layers
 * and intended for algorithms, so the editor body is passed as children.
 */
export function ChartEditorModal({ open, isEditing, onCancel, children }: ChartEditorModalProps) {
  const [page, setPage] = useState<'types' | 'editor'>('types');
  const [chosenSource, setChosenSource] = useState<ChartSourceKind | null>(null);

  useEffect(() => {
    if (!open) return;
    setPage(isEditing ? 'editor' : 'types');
    setChosenSource(null);
  }, [open, isEditing]);

  const handleOpenChange = (next: boolean) => {
    if (next) return;
    const untouched = !isEditing && chosenSource === null;
    if (untouched || window.confirm('Close the chart editor? Any unsaved changes to this chart will be lost.')) {
      onCancel();
    }
  };

  const contextValue = useMemo(() => ({ chosenSource, setChosenSource }), [chosenSource]);
  const typeLabel = chosenSource ? sourceLabel(chosenSource) : undefined;
  const baseTitle = isEditing ? 'Edit chart' : 'Add chart';

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="max-w-[min(96vw,1400px)] w-full max-h-[92vh] overflow-y-auto"
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          {page === 'editor' && (
            <Button type="button" variant="ghost" size="sm" className="-ml-2 w-fit h-7 px-2 text-muted-foreground" onClick={() => setPage('types')}>
              <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Back to data sources
            </Button>
          )}
          <DialogTitle>{page === 'editor' && typeLabel ? `${baseTitle} · ${typeLabel}` : baseTitle}</DialogTitle>
          <DialogDescription>
            {page === 'types'
              ? 'Pick the data source for this chart.'
              : 'Choose a chart style and configure the chart. The preview updates as you go.'}
          </DialogDescription>
        </DialogHeader>
        {page === 'types' && (
          <ChartTypeGallery
            current={chosenSource}
            onPick={(source) => { setChosenSource(source); setPage('editor'); }}
          />
        )}
        {open && (
          <ChartSourceChoiceContext.Provider value={contextValue}>
            <div className={page === 'editor' ? undefined : 'hidden'}>{children}</div>
          </ChartSourceChoiceContext.Provider>
        )}
      </DialogContent>
    </Dialog>
  );
}
