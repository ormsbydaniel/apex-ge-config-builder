import { describe, it, expect } from 'vitest';
import { parseLabelText } from '../BandLabelEditorDialog';

describe('parseLabelText', () => {
  it('reads band number + label rows, keeping the label column', () => {
    expect(parseLabelText('1,1\n2,2\n3,3')).toEqual(['1', '2', '3']);
    expect(parseLabelText('1,B01\n2,B02\n3,B03')).toEqual(['B01', 'B02', 'B03']);
  });

  it('accepts labels on their own, one per line', () => {
    expect(parseLabelText('443\n490\n560')).toEqual(['443', '490', '560']);
  });

  it('still splits a single row of comma separated values', () => {
    expect(parseLabelText('443,490,560')).toEqual(['443', '490', '560']);
  });

  it('round-trips the two-column starting point', () => {
    const labels = ['1', '2', '3'];
    const text = labels.map((l, i) => `${i + 1},${l}`).join('\n');
    expect(parseLabelText(text)).toEqual(labels);
  });
});
