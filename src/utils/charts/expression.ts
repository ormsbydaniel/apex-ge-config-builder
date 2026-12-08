/**
 * Safe arithmetic expressions for chart traces, e.g.
 * "([B08_mean] - [B04_mean]) / ([B08_mean] + [B04_mean])".
 * Supports numbers, bracketed names, + - * /, unary minus and parentheses only.
 * Every name must be bracketed, matching the Explorer (CHARTS.md).
 */
export type ExprNode =
  | { kind: 'num'; value: number }
  | { kind: 'var'; name: string }
  | { kind: 'neg'; arg: ExprNode }
  | { kind: 'bin'; op: '+' | '-' | '*' | '/'; left: ExprNode; right: ExprNode };

type Token = { t: 'num'; v: number } | { t: 'id'; v: string } | { t: 'op'; v: string };

/** Every name in an expression is written in brackets: `[B08_mean]`, `[2025]`. */
export function formatColumnReference(name: string): string {
  return `[${name.replace(/\]/g, ']]')}]`;
}

function tokenize(src: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '[') {
      const start = i++;
      let name = '';
      let closed = false;
      while (i < src.length) {
        if (src[i] === ']') {
          if (src[i + 1] === ']') { name += ']'; i += 2; continue; }
          i++;
          closed = true;
          break;
        }
        name += src[i++];
      }
      if (!closed) throw new Error(`Missing closing bracket at position ${start + 1}`);
      if (!name) throw new Error('Column reference is empty');
      out.push({ t: 'id', v: name });
      continue;
    }
    if ('+-*/()'.includes(c)) { out.push({ t: 'op', v: c }); i++; continue; }
    const num = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(src.slice(i));
    if (num) { out.push({ t: 'num', v: parseFloat(num[0]) }); i += num[0].length; continue; }
    const id = /^[A-Za-z_][A-Za-z0-9_.]*/.exec(src.slice(i));
    if (id) throw new Error(`Unquoted name "${id[0]}" in expression; write it as [${id[0]}]`);
    throw new Error(`Unexpected character "${c}" at position ${i + 1}`);
  }
  return out;
}

export function parseExpression(src: string): ExprNode {
  const tokens = tokenize(src);
  if (tokens.length === 0) throw new Error('Expression is empty');
  let p = 0;
  const peek = () => tokens[p];
    const isOp = (v: string) => { const token = peek(); return token?.t === 'op' && token.v === v; };

  const primary = (): ExprNode => {
    const tok = peek();
    if (!tok) throw new Error('Unexpected end of expression');
    if (tok.t === 'op' && tok.v === '-') { p++; return { kind: 'neg', arg: primary() }; }
    if (tok.t === 'op' && tok.v === '+') { p++; return primary(); }
    if (tok.t === 'op' && tok.v === '(') {
      p++;
      const e = additive();
      if (!isOp(')')) throw new Error('Missing closing parenthesis');
      p++;
      return e;
    }
    if (tok.t === 'num') { p++; return { kind: 'num', value: tok.v }; }
    if (tok.t === 'id') { p++; return { kind: 'var', name: tok.v }; }
    throw new Error(`Unexpected "${tok.v}"`);
  };
  const multiplicative = (): ExprNode => {
    let left = primary();
    while (isOp('*') || isOp('/')) {
      const op = (tokens[p++] as { v: '*' | '/' }).v;
      left = { kind: 'bin', op, left, right: primary() };
    }
    return left;
  };
  const additive = (): ExprNode => {
    let left = multiplicative();
    while (isOp('+') || isOp('-')) {
      const op = (tokens[p++] as { v: '+' | '-' }).v;
      left = { kind: 'bin', op, left, right: multiplicative() };
    }
    return left;
  };
  const ast = additive();
  if (p < tokens.length) throw new Error(`Unexpected "${String(tokens[p].v)}"`);
  return ast;
}

export function expressionVariables(node: ExprNode, acc = new Set<string>()): Set<string> {
  if (node.kind === 'var') acc.add(node.name);
  else if (node.kind === 'neg') expressionVariables(node.arg, acc);
  else if (node.kind === 'bin') { expressionVariables(node.left, acc); expressionVariables(node.right, acc); }
  return acc;
}

/** Evaluate against one row; returns null for missing/non-numeric inputs or non-finite results (e.g. divide by zero). */
export function evaluateExpression(node: ExprNode, row: Record<string, unknown>): number | null {
  const ev = (n: ExprNode): number => {
    switch (n.kind) {
      case 'num': return n.value;
      case 'var': {
        const raw = row[n.name];
        const v = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : NaN;
        return v;
      }
      case 'neg': return -ev(n.arg);
      case 'bin': {
        const a = ev(n.left), b = ev(n.right);
        return n.op === '+' ? a + b : n.op === '-' ? a - b : n.op === '*' ? a * b : a / b;
      }
    }
  };
  const r = ev(node);
  return Number.isFinite(r) ? r : null;
}

export interface ExpressionCheck { ok: boolean; error?: string; unknown: string[] }

export function validateExpression(src: string, columns: string[]): ExpressionCheck {
  try {
    const ast = parseExpression(src);
    const unknown = [...expressionVariables(ast)].filter(v => !columns.includes(v));
    return unknown.length
      ? { ok: false, unknown, error: `Unknown column${unknown.length > 1 ? 's' : ''}: ${unknown.join(', ')}` }
      : { ok: true, unknown: [] };
  } catch (e) {
    return { ok: false, unknown: [], error: (e as Error).message };
  }
}

/** Compute a trace's values for every row; empty array when the expression is invalid. */
export function evaluateExpressionColumn(src: string, rows: Record<string, unknown>[]): (number | null)[] {
  try {
    const ast = parseExpression(src);
    return rows.map(r => evaluateExpression(ast, r));
  } catch {
    return [];
  }
}

// ============= Band expressions (Pixel values / Pixel time series) =============

/** Print an AST back to text, adding brackets only where needed. */
export function formatExpression(node: ExprNode): string {
  const prec = (n: ExprNode) => (n.kind === 'bin' ? (n.op === '+' || n.op === '-' ? 1 : 2) : 3);
  const f = (n: ExprNode): string => {
    switch (n.kind) {
      case 'num': return String(n.value);
      case 'var': return formatColumnReference(n.name);
      case 'neg': return `-${prec(n.arg) < 3 ? `(${f(n.arg)})` : f(n.arg)}`;
      case 'bin': {
        const p = prec(n);
        const l = prec(n.left) < p ? `(${f(n.left)})` : f(n.left);
        const r = prec(n.right) < p || (prec(n.right) === p && (n.op === '-' || n.op === '/')) ? `(${f(n.right)})` : f(n.right);
        return `${l} ${n.op} ${r}`;
      }
    }
  };
  return f(node);
}

export interface BandAlias { alias: string; band: number }

/**
 * Band references accepted by the Explorer for 1-based band N: `N`, `band_N`,
 * and the exact band name when known (case-sensitive). A name wins over numeric forms.
 */
export function bandAliases(bandCount: number, labels: string[] = []): BandAlias[] {
  const out = new Map<string, number>();
  for (let n = 1; n <= bandCount; n++) { out.set(String(n), n); out.set(`band_${n}`, n); }
  labels.forEach((label, i) => { if (i < bandCount && label) out.set(label, i + 1); });
  return [...out].map(([alias, band]) => ({ alias, band }));
}

/** Normalise formatting of a band expression; null when it is invalid or references an unknown band. */
export function canonicalizeBandExpression(src: string, aliases: BandAlias[]): string | null {
  try {
    const known = new Set(aliases.map(a => a.alias));
    const ast = parseExpression(src);
    return [...expressionVariables(ast)].every(v => known.has(v)) ? formatExpression(ast) : null;
  } catch {
    return null;
  }
}

/** Element-wise spectral transform: `[value]` is each band's pixel value, `[band]` its 1-based number. */
export function evaluateSpectralExpression(src: string, values: number[]): (number | null)[] {
  try {
    const ast = parseExpression(src);
    return values.map((v, i) => evaluateExpression(ast, { value: v, band: i + 1 }));
  } catch {
    return [];
  }
}

export interface ExpressionPreset { label: string; name: string; expression: string; hint?: string }

/** One-click spectral (per-band) transforms; need no sensor knowledge. */
export const SPECTRAL_EXPRESSION_PRESETS: ExpressionPreset[] = [
  { label: 'DN → reflectance', name: 'Reflectance', expression: '[value] / 10000', hint: 'Divide by 10 000' },
  { label: 'Percentage', name: 'Percent', expression: '[value] * 100', hint: 'Multiply by 100' },
  { label: '× 1000', name: 'Scaled', expression: '[value] * 1000', hint: 'Multiply by 1000' },
];
