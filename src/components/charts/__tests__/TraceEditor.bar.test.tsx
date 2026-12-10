import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TraceEditor } from '../TraceEditor';

// jsdom lacks ResizeObserver, which the Radix sliders use.
class ResizeObserverStub { observe() {} unobserve() {} disconnect() {} }
(globalThis as unknown as { ResizeObserver?: unknown }).ResizeObserver ??= ResizeObserverStub;

describe('bar trace editor', () => {
  it('shows bar appearance controls without line, marker, or fill sections', () => {
    render(
      <TraceEditor
        trace={{
          y: 'value',
          name: 'Maximum',
          type: 'bar',
          marker: { color: '#ef4444', opacity: 0.65 },
        }}
        traceIndex={0}
        columns={['value']}
        onUpdate={vi.fn()}
        onRemove={vi.fn()}
      />
    );

    expect(screen.getByLabelText('Bar colour')).toBeInTheDocument();
    expect(screen.getByLabelText('Bar opacity')).toBeInTheDocument();
    expect(screen.getByLabelText('Bar border colour')).toBeInTheDocument();
    expect(screen.getByLabelText('Bar border width')).toBeInTheDocument();
    expect(screen.queryByText('Lines')).not.toBeInTheDocument();
    expect(screen.queryByText('Markers')).not.toBeInTheDocument();
    expect(screen.queryByText('Fill')).not.toBeInTheDocument();
  });
});
