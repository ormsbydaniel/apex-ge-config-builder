import React, { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ExpressionsEditor } from '../ExpressionsEditor';
import { ChartConfig } from '@/types/chart';
import { evaluateExpressionColumn } from '@/utils/charts/expression';

afterEach(cleanup);

describe('expression column insertion', () => {
  it('inserts a numeric column as a reference and evaluates its values rather than the year', () => {
    let saved: ChartConfig = { traces: [{ type: 'scatter', expression: '' }] };
    function Editor() {
      const [config, setConfig] = useState(saved);
      return <ExpressionsEditor config={config} columns={['2025', 'Mean']} onConfigChange={next => {
        saved = next;
        setConfig(next);
      }} />;
    }
    render(<Editor />);
    const formula = screen.getByPlaceholderText('([B08_mean] - [B04_mean]) / ([B08_mean] + [B04_mean])');
    fireEvent.focus(formula);
    fireEvent.click(screen.getByRole('button', { name: /^2025$/ }));
    expect(saved.traces?.[0].expression).toBe('[2025]');
    fireEvent.change(formula, { target: { value: '[2025] + 100' } });
    expect(evaluateExpressionColumn(saved.traces?.[0].expression ?? '', [{ '2025': 0 }])).toEqual([100]);
  });
});