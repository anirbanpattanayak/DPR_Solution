import { Injectable, Logger } from '@nestjs/common';

import type { PolicyEvaluationContext } from './interfaces/policy-context.interface';

export interface DslNode {
  eq?: [string, unknown];
  ne?: [string, unknown];
  gt?: [string, unknown];
  lt?: [string, unknown];
  gte?: [string, unknown];
  lte?: [string, unknown];
  and?: DslNode[];
  or?: DslNode[];
  not?: DslNode;
}

export interface DslTraceNode {
  operator: string;
  result: boolean;
  expression?: string;
  left?: unknown;
  right?: unknown;
  children?: DslTraceNode[];
}

const COMPARISON_OPS = new Set(['eq', 'ne', 'gt', 'lt', 'gte', 'lte']);
const LOGICAL_OPS = new Set(['and', 'or', 'not']);
const ALL_OPS = new Set([...COMPARISON_OPS, ...LOGICAL_OPS]);

/**
 * Structured Policy DSL engine.
 * Evaluates JSON-based policy conditions recursively.
 * Supports: eq, ne, gt, lt, gte, lte, and, or, not
 */
@Injectable()
export class PolicyDslEngine {
  private readonly logger = new Logger(PolicyDslEngine.name);

  evaluate(dsl: DslNode, context: PolicyEvaluationContext): boolean {
    try {
      return this.evaluateNode(dsl, context);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'unknown';
      this.logger.warn(`DSL eval failed: ${msg}`);
      return false;
    }
  }

  evaluateWithTrace(dsl: DslNode, context: PolicyEvaluationContext): DslTraceNode {
    try {
      return this.evaluateNodeWithTrace(dsl, context);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'unknown';
      return { operator: 'error', result: false, expression: msg };
    }
  }

  private evaluateNode(node: DslNode, ctx: PolicyEvaluationContext): boolean {
    if (node.and) {
      return node.and.every((child) => this.evaluateNode(child, ctx));
    }
    if (node.or) {
      return node.or.some((child) => this.evaluateNode(child, ctx));
    }
    if (node.not) {
      return !this.evaluateNode(node.not, ctx);
    }

    // Comparison operators
    for (const op of COMPARISON_OPS) {
      const pair = (node as Record<string, unknown>)[op];
      if (pair) {
        const [field, expected] = pair as [string, unknown];
        const actual = this.resolveField(field, ctx);
        return this.compare(actual, expected, op);
      }
    }

    throw new Error('Invalid DSL node: no recognized operator');
  }

  private evaluateNodeWithTrace(node: DslNode, ctx: PolicyEvaluationContext): DslTraceNode {
    if (node.and) {
      const children = node.and.map((child) => this.evaluateNodeWithTrace(child, ctx));
      return { operator: 'and', result: children.every((c) => c.result), children };
    }
    if (node.or) {
      const children = node.or.map((child) => this.evaluateNodeWithTrace(child, ctx));
      return { operator: 'or', result: children.some((c) => c.result), children };
    }
    if (node.not) {
      const child = this.evaluateNodeWithTrace(node.not, ctx);
      return { operator: 'not', result: !child.result, children: [child] };
    }

    for (const op of COMPARISON_OPS) {
      const pair = (node as Record<string, unknown>)[op];
      if (pair) {
        const [field, expected] = pair as [string, unknown];
        const actual = this.resolveField(field, ctx);
        const resolvedExpected = typeof expected === 'string' ? this.resolveField(expected, ctx) : expected;
        const result = this.compare(actual, resolvedExpected, op);
        return { operator: op, result, expression: `${field} ${op} ${JSON.stringify(expected)}`, left: actual, right: resolvedExpected };
      }
    }

    return { operator: 'unknown', result: false, expression: 'Invalid node' };
  }

  private resolveField(field: string, ctx: PolicyEvaluationContext): unknown {
    if (typeof field !== 'string') return field;
    if (field.startsWith('user.')) {
      return (ctx.user as unknown as Record<string, unknown>)[field.slice(5)] ?? null;
    }
    if (field.startsWith('resource.')) {
      return ctx.resource[field.slice(9)] ?? null;
    }
    return field; // Literal value
  }

  private compare(left: unknown, right: unknown, op: string): boolean {
    switch (op) {
      case 'eq': return left === right;
      case 'ne': return left !== right;
      case 'gt': return Number(left) > Number(right);
      case 'lt': return Number(left) < Number(right);
      case 'gte': return Number(left) >= Number(right);
      case 'lte': return Number(left) <= Number(right);
      default: return false;
    }
  }

  /** Validate DSL structure — only allowed operators, correct shapes */
  validate(dsl: unknown): { valid: boolean; error?: string } {
    if (!dsl || typeof dsl !== 'object') {
      return { valid: false, error: 'DSL must be a non-null object' };
    }
    return this.validateNode(dsl as Record<string, unknown>);
  }

  private validateNode(node: Record<string, unknown>): { valid: boolean; error?: string } {
    const keys = Object.keys(node);
    if (keys.length !== 1) {
      return { valid: false, error: `Node must have exactly one operator, got: ${keys.join(', ')}` };
    }

    const op = keys[0]!;
    if (!ALL_OPS.has(op)) {
      return { valid: false, error: `Unknown operator: ${op}` };
    }

    if (op === 'and' || op === 'or') {
      const children = node[op];
      if (!Array.isArray(children) || children.length === 0) {
        return { valid: false, error: `"${op}" must be a non-empty array` };
      }
      for (const child of children) {
        const result = this.validateNode(child as Record<string, unknown>);
        if (!result.valid) return result;
      }
      return { valid: true };
    }

    if (op === 'not') {
      const child = node[op];
      if (!child || typeof child !== 'object' || Array.isArray(child)) {
        return { valid: false, error: '"not" must be a single object' };
      }
      return this.validateNode(child as Record<string, unknown>);
    }

    // Comparison operator
    const pair = node[op];
    if (!Array.isArray(pair) || pair.length !== 2) {
      return { valid: false, error: `"${op}" must be a 2-element array [field, value]` };
    }
    if (typeof pair[0] !== 'string') {
      return { valid: false, error: `"${op}" first element must be a string field path` };
    }

    return { valid: true };
  }
}
