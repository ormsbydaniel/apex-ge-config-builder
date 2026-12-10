import type { ChartTrace } from '@/types/chart';
import { getNextColor } from '@/utils/colorPalettes';

/** Use the same defaults for initial CSV selection and individual/bulk toggles. */
export function addCsvColumnTrace(traces: ChartTrace[], column: string, remembered?: ChartTrace): ChartTrace[] {
  if (traces.some(trace => trace.y === column && !trace.expression)) return traces;
  const template = traces[0];
  return [...traces, remembered ?? {
    y: column,
    name: column,
    type: template?.type ?? 'scatter',
    mode: template?.mode ?? 'lines',
    ...(template?.fill ? { fill: template.fill } : {}),
    ...(template?.orientation ? { orientation: template.orientation } : {}),
    line: { color: getNextColor(traces), width: 2 },
    showlegend: true,
  }];
}