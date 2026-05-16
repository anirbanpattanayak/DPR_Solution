import { BadRequestException, Injectable } from '@nestjs/common';

import { PolicyDslEngine, type DslNode } from './policy-dsl.engine';

/**
 * Standalone DSL validator service.
 * Used by admin APIs to validate DSL before persistence.
 */
@Injectable()
export class PolicyDslValidator {
  constructor(private readonly dslEngine: PolicyDslEngine) {}

  /**
   * Validate a DSL object. Throws BadRequestException on invalid input.
   */
  assertValid(dsl: unknown): void {
    const result = this.dslEngine.validate(dsl);
    if (!result.valid) {
      throw new BadRequestException(`Invalid policy DSL: ${result.error}`);
    }
  }

  /**
   * Validate and return typed DSL node, or null if invalid.
   */
  parse(dsl: unknown): { valid: true; node: DslNode } | { valid: false; error: string } {
    const result = this.dslEngine.validate(dsl);
    if (!result.valid) {
      return { valid: false, error: result.error! };
    }
    return { valid: true, node: dsl as DslNode };
  }
}
