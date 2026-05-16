import { Injectable, Logger } from '@nestjs/common';

import type { PolicyEvaluationContext } from './interfaces/policy-context.interface';
import type { TraceStep, EvaluationTrace } from './interfaces/policy-trace.interface';

const OPERATORS = ['==', '!=', '>=', '<=', '>', '<'] as const;

type CompiledExpr = (ctx: PolicyEvaluationContext) => boolean;

/** Strict whitelist of allowed variable paths */
const ALLOWED_FIELDS = new Set([
  'user.id', 'user.role', 'user.companyId',
  'resource.id', 'resource.status', 'resource.createdBy',
  'resource.projectId', 'resource.sectionId', 'resource.chainage', 'resource.date',
]);

/**
 * Enterprise-grade safe policy expression evaluator.
 * NO eval(). Strict field whitelisting. Type-safe comparisons.
 * Compiled expressions cached with LRU eviction.
 */
@Injectable()
export class PolicyEngineService {
  private readonly logger = new Logger(PolicyEngineService.name);
  private readonly compiledCache = new Map<string, CompiledExpr>();
  private static readonly MAX_CACHE_SIZE = 1000;

  evaluate(condition: string, context: PolicyEvaluationContext): boolean {
    try {
      const compiled = this.compile(condition);
      return compiled(context);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'unknown';
      this.logger.warn(`Policy eval failed: "${condition}" - ${msg}`);
      return false;
    }
  }

  /**
   * Compile a condition string into a reusable evaluator function.
   * LRU cache: re-insert on hit, evict oldest when full.
   */
  compile(condition: string): CompiledExpr {
    const cached = this.compiledCache.get(condition);
    if (cached) {
      // LRU: move to end (most recently used)
      this.compiledCache.delete(condition);
      this.compiledCache.set(condition, cached);
      return cached;
    }

    const trimmed = condition.trim();
    const fn: CompiledExpr = (ctx) => this.evaluateExpr(trimmed, ctx);

    // Evict oldest if at capacity
    if (this.compiledCache.size >= PolicyEngineService.MAX_CACHE_SIZE) {
      const oldest = this.compiledCache.keys().next().value;
      if (oldest) this.compiledCache.delete(oldest);
    }

    this.compiledCache.set(condition, fn);
    return fn;
  }

  validateCondition(condition: string): { valid: boolean; error?: string } {
    // Check parentheses balance
    let depth = 0;
    for (const ch of condition) {
      if (ch === '(') depth++;
      if (ch === ')') depth--;
      if (depth < 0) return { valid: false, error: 'Unmatched closing parenthesis' };
    }
    if (depth !== 0) return { valid: false, error: 'Unmatched opening parenthesis' };

    // Check all variables are whitelisted
    const vars = this.extractVariables(condition);
    for (const v of vars) {
      if (!ALLOWED_FIELDS.has(v)) {
        return { valid: false, error: `Disallowed variable: ${v}` };
      }
    }

    // Check at least one operator exists
    const hasOperator = OPERATORS.some((op) => condition.includes(op));
    if (!hasOperator) return { valid: false, error: 'No valid operator found' };

    return { valid: true };
  }

  private evaluateExpr(expr: string, ctx: PolicyEvaluationContext): boolean {
    // Strip outer parentheses
    const stripped = this.stripParens(expr);
    if (stripped !== expr) return this.evaluateExpr(stripped, ctx);

    // Split by || at top level (lowest precedence)
    const orParts = this.splitAtTopLevel(expr, '||');
    if (orParts.length > 1) {
      return orParts.some((p) => this.evaluateExpr(p.trim(), ctx));
    }

    // Split by && at top level
    const andParts = this.splitAtTopLevel(expr, '&&');
    if (andParts.length > 1) {
      return andParts.every((p) => this.evaluateExpr(p.trim(), ctx));
    }

    // Single comparison
    return this.evaluateComparison(expr, ctx);
  }

  private evaluateComparison(expr: string, ctx: PolicyEvaluationContext): boolean {
    // Try operators longest-first to avoid partial matches
    for (const op of OPERATORS) {
      const idx = this.findOperator(expr, op);
      if (idx === -1) continue;

      const left = this.resolveValue(expr.slice(0, idx).trim(), ctx);
      const right = this.resolveValue(expr.slice(idx + op.length).trim(), ctx);

      return this.compare(left, right, op);
    }
    throw new Error(`No valid operator in: ${expr}`);
  }

  private compare(left: unknown, right: unknown, op: string): boolean {
    // Null-safe equality
    if (op === '==') return left === right;
    if (op === '!=') return left !== right;

    // Numeric comparisons - reject if either side is not a valid number
    const l = Number(left);
    const r = Number(right);
    if (isNaN(l) || isNaN(r)) return false; // Safe: deny on invalid numeric

    switch (op) {
      case '>': return l > r;
      case '<': return l < r;
      case '>=': return l >= r;
      case '<=': return l <= r;
      default: return false;
    }
  }

  private resolveValue(token: string, ctx: PolicyEvaluationContext): unknown {
    if ((token.startsWith("'") && token.endsWith("'")) ||
        (token.startsWith('"') && token.endsWith('"'))) {
      return token.slice(1, -1);
    }
    if (token === 'true') return true;
    if (token === 'false') return false;
    if (token === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(token)) return Number(token);

    if (token.startsWith('user.')) {
      const key = token.slice(5);
      return (ctx.user as unknown as Record<string, unknown>)[key] ?? null;
    }
    if (token.startsWith('resource.')) {
      const key = token.slice(9);
      return ctx.resource[key] ?? null;
    }
    throw new Error(`Unknown token: ${token}`);
  }

  private findOperator(expr: string, op: string): number {
    let inQuote = false;
    let quoteChar = '';
    for (let i = 0; i < expr.length - op.length + 1; i++) {
      const ch = expr[i];
      if (!inQuote && (ch === "'" || ch === '"')) {
        inQuote = true; quoteChar = ch; continue;
      }
      if (inQuote && ch === quoteChar) { inQuote = false; continue; }
      if (inQuote) continue;

      if (expr.slice(i, i + op.length) === op) {
        // For single-char ops, ensure not part of multi-char op
        if (op === '>' && expr[i + 1] === '=') continue;
        if (op === '<' && expr[i + 1] === '=') continue;
        return i;
      }
    }
    return -1;
  }

  private splitAtTopLevel(expr: string, delimiter: string): string[] {
    const parts: string[] = [];
    let depth = 0;
    let current = '';
    let inQuote = false;
    let quoteChar = '';

    for (let i = 0; i < expr.length; i++) {
      const ch = expr[i];
      if (!inQuote && (ch === "'" || ch === '"')) { inQuote = true; quoteChar = ch; current += ch; continue; }
      if (inQuote && ch === quoteChar) { inQuote = false; current += ch; continue; }
      if (inQuote) { current += ch; continue; }

      if (ch === '(') { depth++; current += ch; continue; }
      if (ch === ')') { depth--; current += ch; continue; }

      if (depth === 0 && expr.slice(i, i + delimiter.length) === delimiter) {
        parts.push(current);
        current = '';
        i += delimiter.length - 1;
      } else {
        current += ch;
      }
    }
    parts.push(current);
    return parts;
  }

  private stripParens(expr: string): string {
    if (!expr.startsWith('(') || !expr.endsWith(')')) return expr;
    let depth = 0;
    for (let i = 0; i < expr.length - 1; i++) {
      if (expr[i] === '(') depth++;
      if (expr[i] === ')') depth--;
      if (depth === 0) return expr; // Parens don't wrap entire expr
    }
    return expr.slice(1, -1);
  }

  private extractVariables(condition: string): string[] {
    const matches = condition.match(/\b(user|resource)\.\w+/g);
    return matches ?? [];
  }

  /**
   * Evaluate with full trace — parallel debug layer.
   * Does NOT affect existing evaluate() flow.
   */
  evaluateWithTrace(condition: string, context: PolicyEvaluationContext): EvaluationTrace {
    const steps: TraceStep[] = [];
    try {
      const result = this.evaluateExprWithTrace(condition.trim(), context, steps);
      return { result, steps };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'unknown';
      return { result: false, steps, error: msg };
    }
  }

  private evaluateExprWithTrace(
    expr: string,
    ctx: PolicyEvaluationContext,
    steps: TraceStep[],
  ): boolean {
    const stripped = this.stripParens(expr);
    if (stripped !== expr) return this.evaluateExprWithTrace(stripped, ctx, steps);

    const orParts = this.splitAtTopLevel(expr, '||');
    if (orParts.length > 1) {
      return orParts.some((p) => this.evaluateExprWithTrace(p.trim(), ctx, steps));
    }

    const andParts = this.splitAtTopLevel(expr, '&&');
    if (andParts.length > 1) {
      return andParts.every((p) => this.evaluateExprWithTrace(p.trim(), ctx, steps));
    }

    return this.evaluateComparisonWithTrace(expr, ctx, steps);
  }

  private evaluateComparisonWithTrace(
    expr: string,
    ctx: PolicyEvaluationContext,
    steps: TraceStep[],
  ): boolean {
    for (const op of OPERATORS) {
      const idx = this.findOperator(expr, op);
      if (idx === -1) continue;

      const leftToken = expr.slice(0, idx).trim();
      const rightToken = expr.slice(idx + op.length).trim();
      const left = this.resolveValue(leftToken, ctx);
      const right = this.resolveValue(rightToken, ctx);
      const result = this.compare(left, right, op);

      steps.push({ expression: expr, left: String(left), right: String(right), operator: op, result });
      return result;
    }
    throw new Error(`No valid operator in: ${expr}`);
  }
}
