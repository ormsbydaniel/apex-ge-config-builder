import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { cleanBandNames, duplicateBandName } from '@/utils/charts/bandNames';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bandCount: number;
  initialNames: string[];
  cogCount?: number;
  onSave: (names: string[] | undefined, applyToAll: boolean) => void;
}

/** Edit `bandNames` for a COG data entry, one name per band in band order. */
export function BandNamesDialog({ open, onOpenChange, bandCount, initialNames, cogCount = 0, onSave }: Props) {
  const [names, setNames] = useState<string[]>([]);
  const [applyToAll, setApplyToAll] = useState(false);

  useEffect(() => {
    if (!open) return;
    setNames(Array.from({ length: bandCount }, (_, i) => initialNames[i] ?? ''));
    setApplyToAll(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const duplicate = duplicateBandName(names);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Band names</DialogTitle>
          <DialogDescription>
            Names are case-sensitive and used in chart expressions, e.g. [B04]. Leave all empty to use band numbers.
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
          {names.map((n, i) => (
            <div key={i} className="flex items-center gap-2">
              <Label htmlFor={`band-name-${i}`} className="w-16 text-xs text-muted-foreground">Band {i + 1}</Label>
              <Input
                id={`band-name-${i}`}
                className="h-8"
                value={n}
                placeholder={`band_${i + 1}`}
                onChange={e => setNames(prev => prev.map((p, j) => (j === i ? e.target.value : p)))}
              />
            </div>
          ))}
        </div>
        {duplicate && <p className="text-xs text-destructive">"{duplicate}" is used for more than one band.</p>}
        {cogCount > 1 && (
          <div className="flex items-center gap-2">
            <Checkbox id="band-names-all" checked={applyToAll} onCheckedChange={v => setApplyToAll(v === true)} />
            <Label htmlFor="band-names-all" className="text-sm">Apply to all {cogCount} COG sources in this layer</Label>
          </div>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={() => setNames(names.map(() => ''))}>Clear</Button>
          <Button
            disabled={!!duplicate}
            onClick={() => { onSave(cleanBandNames(names, bandCount), applyToAll); onOpenChange(false); }}
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
