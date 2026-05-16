import { BadRequestException, Injectable } from '@nestjs/common';

import type { UiTreeNode } from './dsl-tree.converter';

const MAX_DEPTH = 10;
const VALID_OPERATORS = new Set(['and', 'or', 'not', 'eq', 'ne', 'gt', 'lt', 'gte', 'lte']);
const LOGICAL_OPS = new Set(['and', 'or', 'not']);

/**
 * Validates UI tree input from the visual policy builder.
 * Prevents invalid structures, infinite nesting, and bad operator types.
 */
@Injectable()
export class UiTreeValidator {
  validate(tree: unknown): { valid: boolean; error?: string } {
    if (!tree || typeof tree !== 'object') {
      return { valid: false, error: 'Tree must be a non-null object' };
    }
    return this.validateNode(tree as UiTreeNode, 0);
  }

  assertValid(tree: unknown): void {
    const result = this.validate(tree);
    if (!result.valid) {
      throw new BadRequestException(`Invalid tree: ${result.error}`);
    }
  }

  private validateNode(node: UiTreeNode, depth: number): { valid: boolean; error?: string } {
    if (depth > MAX_DEPTH) {
      return { valid: false, error: `Max nesting depth (${MAX_DEPTH}) exceeded` };
    }

    if (!node.id || typeof node.id !== 'string') {
      return { valid: false, error: 'Each node must have a string id' };
    }

    if (node.type !== 'operator' && node.type !== 'comparison') {
      return { valid: false, error: `Invalid node type: ${node.type}` };
    }

    if (!node.operator || !VALID_OPERATORS.has(node.operator)) {
      return { valid: false, error: `Invalid operator: ${node.operator}` };
    }

    if (node.type === 'operator') {
      if (!LOGICAL_OPS.has(node.operator)) {
        return { valid: false, error: `Operator node must use and/or/not, got: ${node.operator}` };
      }
      if (!Array.isArray(node.children) || node.children.length === 0) {
        return { valid: false, error: `Operator "${node.operator}" must have children` };
      }
      if (node.operator === 'not' && node.children.length !== 1) {
        return { valid: false, error: '"not" must have exactly 1 child' };
      }
      for (const child of node.children) {
        const r = this.validateNode(child, depth + 1);
        if (!r.valid) return r;
      }
      return { valid: true };
    }

    // Comparison node
    if (!node.field || typeof node.field !== 'string') {
      return { valid: false, error: 'Comparison node must have a string field' };
    }
    if (node.value === undefined) {
      return { valid: false, error: 'Comparison node must have a value' };
    }

    return { valid: true };
  }
}
