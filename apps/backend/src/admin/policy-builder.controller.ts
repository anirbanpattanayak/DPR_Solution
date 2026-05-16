import { Body, Controller, ForbiddenException, Get, NotFoundException, Param, ParseUUIDPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';
import { PolicyDslValidator } from '../policy/policy-dsl.validator';
import { PolicyResolverService } from '../policy/policy-resolver.service';
import { successResponse } from '../common/interfaces/api-response.interface';
import { DslTreeConverter, type UiTreeNode } from './dsl-tree.converter';
import { UiTreeValidator } from './ui-tree.validator';
import type { DslNode } from '../policy/policy-dsl.engine';

interface CreatePolicyUiDto {
  name: string;
  module: string;
  action: string;
  tree: UiTreeNode;
  effect?: 'ALLOW' | 'DENY';
  priority?: number;
  description?: string;
  category?: string;
  tags?: string[];
}

interface UpdatePolicyUiDto {
  name?: string;
  tree?: UiTreeNode;
  effect?: 'ALLOW' | 'DENY';
  priority?: number;
  description?: string;
  category?: string;
  tags?: string[];
}

interface AuthenticatedRequest {
  user: { role: string; tenantId?: string };
  tenantId?: string;
}

/**
 * Policy Builder APIs — UI-friendly endpoints for visual policy editing.
 */
@Controller('v1/admin/policies')
@UseGuards(JwtAuthGuard)
export class PolicyBuilderController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly converter: DslTreeConverter,
    private readonly treeValidator: UiTreeValidator,
    private readonly dslValidator: PolicyDslValidator,
    private readonly resolver: PolicyResolverService,
  ) {}

  @Get(':id/ui')
  async getForUi(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthenticatedRequest) {
    this.assertAdmin(req);
    const tenantId = req.tenantId ?? req.user.tenantId;

    const policy = await this.prisma.prisma.policy.findFirst({
      where: { id, ...(tenantId ? { tenantId } : {}) },
    });
    if (!policy) throw new NotFoundException('Policy not found');

    const tree = policy.conditionDsl
      ? this.converter.dslToTree(policy.conditionDsl as DslNode)
      : null;

    return successResponse({
      id: policy.id,
      name: (policy as unknown as Record<string, unknown>).name ?? null,
      description: policy.description,
      module: policy.module,
      action: policy.action,
      effect: policy.effect,
      priority: policy.priority,
      category: (policy as unknown as Record<string, unknown>).category ?? null,
      tags: (policy as unknown as Record<string, unknown>).tags ?? [],
      version: (policy as unknown as Record<string, unknown>).version ?? 1,
      tree,
      rawDsl: policy.conditionDsl,
      condition: policy.condition,
      lastUpdated: policy.updatedAt,
    }, 'Policy loaded for UI');
  }

  @Post('ui')
  async createFromUi(@Body() dto: CreatePolicyUiDto, @Req() req: AuthenticatedRequest) {
    this.assertAdmin(req);
    const tenantId = req.tenantId ?? req.user.tenantId;

    this.treeValidator.assertValid(dto.tree);
    const dsl = this.converter.treeToDsl(dto.tree);
    this.dslValidator.assertValid(dsl);

    const policy = await this.prisma.prisma.policy.create({
      data: {
        name: dto.name,
        module: dto.module,
        action: dto.action,
        condition: JSON.stringify(dsl),
        conditionDsl: dsl as unknown as Record<string, unknown>,
        effect: dto.effect ?? 'ALLOW',
        priority: dto.priority ?? 0,
        description: dto.description ?? null,
        category: dto.category ?? null,
        tags: dto.tags ?? [],
        version: 1,
        riskLevel: 'medium',
        tenantId: tenantId ?? null,
      },
    });

    this.resolver.invalidateCache(tenantId);

    return successResponse({
      id: policy.id,
      name: (policy as unknown as Record<string, unknown>).name,
      version: (policy as unknown as Record<string, unknown>).version,
      tree: dto.tree,
      rawDsl: dsl,
    }, 'Policy created from UI builder');
  }

  @Patch(':id/ui')
  async updateFromUi(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdatePolicyUiDto, @Req() req: AuthenticatedRequest) {
    this.assertAdmin(req);
    const tenantId = req.tenantId ?? req.user.tenantId;

    const existing = await this.prisma.prisma.policy.findFirst({
      where: { id, ...(tenantId ? { tenantId } : {}) },
    });
    if (!existing) throw new NotFoundException('Policy not found');

    const data: Record<string, unknown> = {
      version: ((existing as unknown as Record<string, unknown>).version as number ?? 0) + 1,
    };

    if (dto.tree) {
      this.treeValidator.assertValid(dto.tree);
      const dsl = this.converter.treeToDsl(dto.tree);
      this.dslValidator.assertValid(dsl);
      data.conditionDsl = dsl as unknown as Record<string, unknown>;
      data.condition = JSON.stringify(dsl);
    }
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.effect !== undefined) data.effect = dto.effect;
    if (dto.priority !== undefined) data.priority = dto.priority;
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.category !== undefined) data.category = dto.category;
    if (dto.tags !== undefined) data.tags = dto.tags;

    const updated = await this.prisma.prisma.policy.update({ where: { id }, data });
    this.resolver.invalidateCache(tenantId);

    return successResponse({
      id: updated.id,
      version: (updated as unknown as Record<string, unknown>).version,
    }, 'Policy updated');
  }

  private assertAdmin(req: AuthenticatedRequest): void {
    if (req.user.role !== 'ADMIN') {
      throw new ForbiddenException('Admin access required');
    }
  }
}
