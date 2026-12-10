/** Field Values (inline pie) selection helpers. */

/** Turns a field on or off, keeping the selection in list order (unlisted fields stay at the end). */
export function toggleFieldSelection(all: string[], selected: string[], name: string, on: boolean): string[] {
  const set = new Set(selected);
  if (on) set.add(name); else set.delete(name);
  const listed = all.filter(n => set.has(n));
  const extra = selected.filter(n => set.has(n) && !all.includes(n));
  if (on && !all.includes(name) && !extra.includes(name)) extra.push(name);
  return [...listed, ...extra];
}
