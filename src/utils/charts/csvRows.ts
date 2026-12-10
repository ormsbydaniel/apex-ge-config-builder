/**
 * CSV row helpers shared by the chart preview, matching the Explorer's
 * CHARTS.md contract: `sources[n].sortRows: "x"` sorts rows by the X column
 * before plotting, and `traces[n].errorY` names a column of ± error values.
 */

const toNumber = (v: unknown): number | null => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  return null;
};

const toTime = (v: unknown): number | null => {
  if (v instanceof Date) return v.getTime();
  if (typeof v !== 'string' || !v.trim()) return null;
  const t = Date.parse(v);
  return Number.isNaN(t) ? null : t;
};

/** Stable sort of rows by the X column: numeric, then date, then text order; empty values last. */
export function sortRowsByX<T extends Record<string, unknown>>(rows: T[], xColumn: string): T[] {
  const values = rows.map(r => r[xColumn]);
  const present = values.filter(v => v !== null && v !== undefined && v !== '');
  const allNumeric = present.length > 0 && present.every(v => toNumber(v) !== null);
  const allDates = !allNumeric && present.length > 0 && present.every(v => toTime(v) !== null);
  const key = (v: unknown): number | string | null => {
    if (v === null || v === undefined || v === '') return null;
    if (allNumeric) return toNumber(v);
    if (allDates) return toTime(v);
    return String(v);
  };
  return rows
    .map((row, i) => ({ row, i, k: key(row[xColumn]) }))
    .sort((a, b) => {
      if (a.k === null || b.k === null) return a.k === b.k ? a.i - b.i : a.k === null ? 1 : -1;
      if (typeof a.k === 'number' && typeof b.k === 'number') return a.k - b.k || a.i - b.i;
      return String(a.k).localeCompare(String(b.k), undefined, { numeric: true }) || a.i - b.i;
    })
    .map(e => e.row);
}

/** Error-bar values for a column; non-numeric cells become null (no bar). */
export function errorYValues(rows: Record<string, unknown>[], column: string): (number | null)[] {
  return rows.map(r => toNumber(r[column]));
}
