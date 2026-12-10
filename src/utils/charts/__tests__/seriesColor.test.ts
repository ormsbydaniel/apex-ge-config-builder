import { describe, expect, it } from 'vitest';
import { extractHexColor, extractOpacity } from '@/utils/colorPalettes';

describe('per-item series colour controls', () => {
  it('uses the first per-item colour for the single-colour picker', () => {
    expect(extractHexColor(['rgba(255, 0, 0, 0.5)', '#0000ff'])).toBe('#ff0000');
    expect(extractOpacity(['rgba(255, 0, 0, 0.5)', '#0000ff'])).toBe(0.5);
  });
  it('uses the fallback for an empty colour list', () => {
    expect(extractHexColor([], '#123456')).toBe('#123456');
    expect(extractOpacity([], 0.7)).toBe(0.7);
  });
});