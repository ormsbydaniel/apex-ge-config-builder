import { describe, it, expect } from 'vitest';
import { parseCSV } from '../csvParser';

describe('csvParser line endings', () => {
  it('parses a CSV that uses bare carriage returns as line breaks', () => {
    const text = 'Date,Post_NOx,Prior_NOx\r2019-1,12.5,10.5\r2019-2,13.5,11.5';
    const parsed = parseCSV(text);

    expect(parsed.error).toBeUndefined();
    expect(parsed.columns).toEqual(['Date', 'Post_NOx', 'Prior_NOx']);
    expect(parsed.data).toHaveLength(2);
    expect(parsed.data[0]).toEqual({ Date: '2019-1', Post_NOx: 12.5, Prior_NOx: 10.5 });
    expect(parsed.data[1]).toEqual({ Date: '2019-2', Post_NOx: 13.5, Prior_NOx: 11.5 });
  });

  it('parses CRLF and LF files unchanged', () => {
    const crlf = parseCSV('Date,Value\r\n2019-1,4\r\n2019-2,6\r\n');
    const lf = parseCSV('Date,Value\n2019-1,4\n2019-2,6\n');

    expect(crlf.columns).toEqual(['Date', 'Value']);
    expect(crlf.data).toHaveLength(2);
    expect(crlf.data[1]).toEqual({ Date: '2019-2', Value: 6 });
    expect(lf.data).toEqual(crlf.data);
  });
});
