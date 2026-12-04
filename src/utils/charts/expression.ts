/**
 * Safe arithmetic expressions for chart traces, e.g.
 * "(B08_mean - B04_mean) / (B08_mean + B04_mean)".
 * Supports numbers, column identifiers, + - * /, unary minus and parentheses only.
 */
export type ExprNode =
  | { kind: 'num'; value: number }
  | { kind: 'var'; name: string }
  | { kind: 'neg'; arg: ExprNode }
  | { kind: 'bin'; op: '+' | '-' | '*' | '/'; left: ExprNode; right: ExprNode };

type Token = { t: 'num'; v: number } | { t: 'id'; v: string } | { t: 'op'; v: string };

function tokenize(src: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if ('+-*/()'.includes(c)) { out.push({ t: 'op', v: c }); i++; continue; }
    const num = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(src.slice(i));
    if (num) { out.push({ t: 'num', v: parseFloat(num[0]) }); i += num[0].length; continue; }
    const id = /^[A-Za-z_][A-Za-z0-9_.]*/.exec(src.slice(i));
    if (id) { out.push({ t: 'id', v: id[0] }); i += id[0].length; continue; }
    throw new Error(`Unexpected character "${c}" at position ${i + 1}`);
  }
  return out;
}

export function parseExpression(src: string): ExprNode {
  const tokens = tokenize(src);
  if (tokens.length === 0) throw new Error('Expression is empty');
  let p = 0;
  const peek = () => tokens[p];
  const isOp = (v: string) => peek()?.t === 'op' && peek()!.v === v;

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
