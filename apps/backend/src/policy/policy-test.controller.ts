import { Body, Controller, ForbiddenException, Post, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';
import { successResponse } from '../common/interfaces/api-response.interface';
import { PolicyDslEngine, type DslNode } from './policy-dsl.engine';
import { PolicyDslValidator } from './policy-dsl.validator';
import type { PolicyEvaluationContext } from './interfaces/policy-context.interface';

interface PolicyTestDto {
  conditionDsl: Record<string, unknown>;
  context: {
    user: { id: string; role: string; companyId?: string | null };
    resource: Record<string, unknown>;
  };
}

interface UiTreeNode {
  label: string;
  type: 'operator' | 'comparison';
  result: boolean;
  message: string;
  children?: UiTreeNode[];
}

/**
 * Policy Test API — evaluates DSL against simulated context.
 * Returns UI-ready tree structure for admin dashboards.
 */
@Controller('v1/policy')
@UseGuards(JwtAuthGuard)
export class PolicyTestController {
  constructor(
    private readonly dslEngine: PolicyDslEngine,
    private readonly dslValidator: PolicyDslValidator,
    private readonly prisma: PrismaService,
  ) {}

  @Post('test-dsl')
  @Throttle({ default: { ttl: 60000, limit: 20 } })
  async testDsl(@Body() dto: PolicyTestDto, @Req() req: any) {
    if (req.user?.role !== 'ADMIN') {
      throw new ForbiddenException('Policy testing requires ADMIN role');
    }

    this.dslValidator.assertValid(dto.conditionDsl);

    const context: PolicyEvaluationContext = {
      user: { id: dto.context.user.id, role: dto.context.user.role, companyId: dto.context.user.companyId ?? null },
      resource: dto.context.resource,
    };

    const trace = this.dslEngine.evaluateWithTrace(dto.conditionDsl as DslNode, context);
    const tree = this.buildUiTree(trace);

    return successResponse({
      result: trace.result,
      decision: trace.result ? 'ALLOW' : 'DENY',
      tree,
      summary: trace.result
        ? '✅ Policy condition would ALLOW access'
        : '❌ Policy condition would DENY access',
    }, 'DSL test complete');
  }

  private buildUiTree(node: { operator: string; result: boolean; expression?: string; left?: unknown; right?: unknown; children?: any[] }): UiTreeNode {
    if (node.children && node.children.length > 0) {
      return {
        label: node.operator.toUpperCase(),
        type: 'operator',
        result: node.result,
        message: `${node.operator.toUpperCase()} → ${node.result ? 'PASS' : 'FAIL'}`,
        children: node.children.map((c) => this.buildUiTree(c)),
      };
    }

    return {
      label: node.expression ?? node.operator,
      type: 'comparison',
      result: node.result,
      message: `${node.left} ${node.operator} ${node.right} → ${node.result ? 'TRUE' : 'FALSE'}`,
    };
  }
}
