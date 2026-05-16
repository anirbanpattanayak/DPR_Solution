import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';

import type { DslNode } from '../policy/policy-dsl.engine';

/**
 * UI-friendly tree node for visual policy builder.
 * Each node has a unique id for drag-drop operations.
 */
export interface UiTreeNode {
  id: string;
  type: 'operator' | 'comparison';
  operator?: string;
  field?: string;
  value?: unknown;
  children?: UiTreeNode[];
}

const COMPARISON_OPS = new Set(['eq', 'ne', 'gt', 'lt', 'gte', 'lte']);

/**
 * Converts between engine DSL format and UI-friendly tree format.
 * DSL: { "and": [{ "eq": ["resource.status", "draft"] }] }
 * Tree: { id, type: "operator", operator: "and", children: [...] }
 */
@Injectable()
export class DslTreeConverter {
  /**
   * Convert engine DSL → UI tree (for editing in visual builder)
   */
  dslToTree(dsl: DslNode): UiTreeNode {
    if (dsl.and) {
      return {
        id: randomUUID(),
        type: 'operator',
        operator: 'and',
        children: dsl.and.map((child) => this.dslToTree(child)),
      };
    }
    if (dsl.or) {
      return {
        id: randomUUID(),
        type: 'operator',
        operator: 'or',
        children: dsl.or.map((child) => this.dslToTree(child)),
      };
    }
    if (dsl.not) {
      return {
        id: randomUUID(),
        type: 'operator',
        operator: 'not',
        children: [this.dslToTree(dsl.not)],
      };
    }

    for (const op of COMPARISON_OPS) {
      const pair = (dsl as Record<string, unknown>)[op];
      if (Array.isArray(pair) && pair.length === 2) {
        return {
          id: randomUUID(),
          type: 'comparison',
          operator: op,
          field: pair[0] as string,
          value: pair[1],
        };
      }
    }

    return { id: randomUUID(), type: 'comparison', operator: 'eq', field: '', value: '' };
  }

  /**
   * Convert UI tree → engine DSL (for storage and evaluation)
   */
  treeToDsl(tree: UiTreeNode): DslNode {
    if (tree.type === 'operator') {
      const children = (tree.children ?? []).map((c) => this.treeToDsl(c));

      if (tree.operator === 'and') return { and: children };
      if (tree.operator === 'or') return { or: children };
      if (tree.operator === 'not' && children.length > 0) return { not: children[0] };
    }

    // Comparison node
    const op = tree.operator ?? 'eq';
    const field = tree.field ?? '';
    const value = tree.value ?? '';
    return { [op]: [field, value] } as unknown as DslNode;
  }
}
