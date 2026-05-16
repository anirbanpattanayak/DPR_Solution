import { Body, Controller, ForbiddenException, Post, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PolicyDslEngine, type DslNode, type DslTraceNode } from '../policy/policy-dsl.engine';
import { PolicyDslValidator } from '../policy/policy-dsl.validator';
import { successResponse } from '../common/interfaces/api-response.interface';
import { DslTreeConverter } from './dsl-tree.converter';
import { UiTreeValidator } from './ui-tree.validator';
import type { UiTreeNode } from './dsl-tree.converter';
import type { PolicyEvaluationContext } from '../policy/interfaces/policy-context.interface';

interface PreviewFromDslDto {
  conditionDsl: Record<string, unknown>;
  context: { user: { id: string; role: string; companyId?: string | null }; resource: Record<string, unknown> };
}

interface PreviewFromTreeDto {
  tree: UiTreeNode;
  context: { user: { id: string; role: string; companyId?: string | null }; resource: Record<string, unknown> };
}

interface AuthenticatedRequest {
  user: { role: string; tenantId?: string };
  tenantId?: string;
}

@Controller('v1/admin/policy')
@UseGuards(JwtAuthGuard)
export class PolicyPreviewController {
  constructor(
    private readonly dslEngine: PolicyDslEngine,
    private readonly dslValidator: PolicyDslValidator,
    private readonly converter: DslTreeConverter,
    private readonly treeValidator: UiTreeValidator,
  ) {}

  @Post('preview')
  @Throttle({ default: { ttl: 60000, limit: 30 } })
  async preview(@Body() dto: PreviewFromDslDto | PreviewFromTreeDto, @Req() req: AuthenticatedRequest) {
    this.assertAdmin(req);

    let dsl: DslNode;
    if ('tree' in dto) {
      this.treeValidator.assertValid(dto.tree);
      dsl = this.converter.treeToDsl(dto.tree);
    } else {
      this.dslValidator.assertValid(dto.conditionDsl);
      dsl = dto.conditionDsl as DslNode;
    }

    const context: PolicyEvaluationContext = {
      user: { id: dto.context.user.id, role: dto.context.user.role, companyId: dto.context.user.companyId ?? null },
      resource: dto.context.resource,
    };

    const trace = this.dslEngine.evaluateWithTrace(dsl, context);
    const tree = this.converter.dslToTree(dsl);
    const explanation = this.buildExplanation(trace);

    return successResponse({ result: trace.result, decision: trace.result ? 'ALLOW' : 'DENY', tree, traceTree: trace, explanation }, 'Policy preview complete');
  }

  private buildExplanation(trace: DslTraceNode): string[] {
    const lines: string[] = [];
    this.walkTrace(trace, lines, 0);
    return lines;
  }

  private walkTrace(node: DslTraceNode, lines: string[], depth: number): void {
    const indent = '  '.repeat(depth);
    if (node.children && node.children.length > 0) {
      lines.push(`${indent}${node.operator.toUpperCase()} → ${node.result ? '✅ PASS' : '❌ FAIL'}`);
      for (const child of node.children) this.walkTrace(child, lines, depth + 1);
    } else {
      lines.push(`${indent}${node.expression ?? node.operator}: ${node.left} ${node.operator} ${node.right} → ${node.result ? 'TRUE' : 'FALSE'}`);
    }
  }

  private assertAdmin(req: AuthenticatedRequest): void {
    if (req.user.role !== 'ADMIN') {
      throw new ForbiddenException('Admin access required');
    }
  }
}
