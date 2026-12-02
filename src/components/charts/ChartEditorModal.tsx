import React from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface ChartEditorModalProps {
  open: boolean;
  isEditing: boolean;
  /** Called when the user dismisses the modal (Escape / close button) and confirms discarding. */
  onCancel: () => void;
  children: React.ReactNode;
}

/**
 * Landscape modal hosting the chart editor form. Shared by layers today and
 * intended for algorithms (Phase 3), so the editor body is passed as children.
 */
export function ChartEditorModal({ open, isEditing, onCancel, children }: ChartEditorModalProps) {
  const handleOpenChange = (next: boolean) => {
    if (next) return;
    if (window.confirm('Close the chart editor? Any unsaved changes to this chart will be lost.')) {
      onCancel();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="max-w-[min(96vw,1400px)] w-full max-h-[92vh] overflow-y-auto"
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Chart' : 'Add Chart'}</DialogTitle>
          <DialogDescription>Configure the data source and chart settings. The preview updates as you go.</DialogDescription>
        </DialogHeader>
        {open && children}
      </DialogContent>
    </Dialog>
  );
}
