import React, { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TraceStyleSelector } from '../TraceStyleSelector';
import { TraceEditor } from '../TraceEditor';
import { ChartTrace } from '@/types/chart';

class ResizeObserverStub { observe() {} unobserve() {} disconnect() {} }
(globalThis as unknown as { ResizeObserver?: unknown }).ResizeObserver ??= ResizeObserverStub;
afterEach(cleanup);

describe('expression trace styling', () => {
  for (const expression of ['band * 1000', '(band_3 + band_4) / (band_4 - band_3)', '(B08_mean - B04_mean) / (B08_mean + B04_mean)']) {
    it(`edits the selected expression without changing the original trace: ${expression}`, () => {
      const onUpdate = vi.fn();
      const traces: ChartTrace[] = [
        { name: 'Original', type: 'scatter', mode: 'lines' },
        { name: 'Calculated', expression, type: 'scatter', mode: 'lines' },
      ];
      function Editor() {
        const [index, setIndex] = useState(0);
        return <>
          <TraceStyleSelector traces={traces} selectedIndex={index} onSelect={setIndex} />
          <TraceEditor trace={traces[index]} traceIndex={index} columns={[]} hideYColumn hideLegendToggle hideRemoveButton
            onUpdate={trace => onUpdate(index, trace)} onRemove={vi.fn()} />
        </>;
      }
      render(<Editor />);
      fireEvent.click(screen.getByRole('button', { name: 'Calculated' }));
      fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Styled expression' } });
      expect(onUpdate).toHaveBeenCalledWith(1, { ...traces[1], name: 'Styled expression' });
      expect(traces[0].name).toBe('Original');
    });
  }
});