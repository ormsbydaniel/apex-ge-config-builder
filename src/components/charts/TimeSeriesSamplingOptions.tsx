import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DEFAULT_MAX_SAMPLE_BYTES, type SamplingDraft } from '@/utils/charts/timeSeriesSampling';

interface Props {
  value: SamplingDraft;
  onChange: (next: SamplingDraft) => void;
}

const FIELDS: { key: keyof SamplingDraft; label: string; help: string; placeholder: string; numeric: boolean }[] = [
  { key: 'nodata', label: 'No-data value', help: "Treated as missing. Leave empty to use each file's own no-data value.", placeholder: 'e.g. -9999', numeric: true },
  { key: 'projection', label: 'Fallback Coordinate Reference System', help: "Used for files that don't declare one.", placeholder: 'e.g. EPSG:32633', numeric: false },
  { key: 'maxSamples', label: 'Max samples', help: 'Thins long series to this many evenly spaced dates, keeping the first and last.', placeholder: 'All dates', numeric: true },
  { key: 'maxUnknownReads', label: 'Max unindexed reads', help: 'Most files opened per click when their extent is not yet known.', placeholder: 'Explorer default', numeric: true },
  { key: 'maxSampleBytes', label: 'Max bytes per sample', help: 'Skips files whose block for one pixel is larger than this.', placeholder: `${DEFAULT_MAX_SAMPLE_BYTES} (4 MB)`, numeric: true },
];

export function TimeSeriesSamplingOptions({ value, onChange }: Props) {
  return (
    <section className="rounded-md border p-3 space-y-3">
      <div>
        <h3 className="text-sm font-medium">Sampling options</h3>
        <p className="text-xs text-muted-foreground">Optional. Empty fields use the Explorer defaults.</p>
      </div>
        {FIELDS.map(f => (
          <div key={f.key} className="space-y-1">
            <Label htmlFor={`ts-sampling-${f.key}`} className="text-xs">{f.label}</Label>
            <Input
              id={`ts-sampling-${f.key}`}
              inputMode={f.numeric ? 'numeric' : undefined}
              value={value[f.key]}
              placeholder={f.placeholder}
              onChange={e => onChange({ ...value, [f.key]: e.target.value })}
              className="h-8"
            />
            <p className="text-xs text-muted-foreground">{f.help}</p>
          </div>
        ))}
    </section>
  );
}
