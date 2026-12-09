import React from 'react';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';

interface Props {
  index: number;
  count: number;
  truncated: boolean;
  label: string;
  missing: number;
  loading: boolean;
  error: string | null;
  onChange: (index: number) => void;
}

/** Previous/Next bar for stepping through sampled features in the Field Values preview. */
export function FeatureSampleNavigator({ index, count, truncated, label, missing, loading, error, onChange }: Props) {
  if (loading) {
    return <p className="text-xs text-muted-foreground text-center mt-2 italic flex items-center justify-center gap-1"><Loader2 className="h-3 w-3 animate-spin" />Loading features… preview shows equal slices until done</p>;
  }
  if (error || count === 0) {
    return <p className="text-xs text-muted-foreground text-center mt-2 italic">{error ? `Couldn't read features (${error}), so the preview shows equal slices.` : 'No features found, so the preview shows equal slices.'}</p>;
  }
  return (
    <div className="mt-2 flex items-center justify-between gap-2">
      <Button type="button" variant="outline" size="sm" className="h-7 text-xs" disabled={index <= 0} onClick={() => onChange(index - 1)}>
        <ChevronLeft className="h-3 w-3 mr-1" />Previous
      </Button>
      <div className="text-xs text-center min-w-0">
        <span className="text-muted-foreground">Feature {index + 1} of {truncated ? `first ${count}` : count} · </span>
        <span className="font-medium truncate">{label}</span>
        {missing > 0 && <span className="block text-muted-foreground">{missing} field{missing === 1 ? '' : 's'} missing on this feature</span>}
      </div>
      <Button type="button" variant="outline" size="sm" className="h-7 text-xs" disabled={index >= count - 1} onClick={() => onChange(index + 1)}>
        Next<ChevronRight className="h-3 w-3 ml-1" />
      </Button>
    </div>
  );
}
