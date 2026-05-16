import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { PolicyEngineService } from './policy-engine.service';
import { PolicyDslEngine } from './policy-dsl.engine';
import { PolicyResolverService } from './policy-resolver.service';
import { CreatePolicyDto, UpdatePolicyDto } from './dto/policy.dto';

const VALID_RISK_LEVELS = new Set(['low', 'medium', 'high']);

@Injectable()
export class PolicyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly engine: PolicyEngineService,
    private readonly dslEngine: PolicyDslEngine,
    private readonly resolver: PolicyResolverService,
  ) {}

  async create(dto: CreatePolicyDto, tenantId?: string) {
    // DSL validation (strict — reject malformed DSL)
    if (dto.conditionDsl) {
      const dslValidation = this.dslEngine.validate(dto.conditionDsl);
      if (!dslValidation.valid) {
        throw new BadRequestException(`Invalid DSL: ${dslValidation.error}`);
      }
    }

    // String condition validation (only required if no DSL)
    if (!dto.conditionDsl) {
      const validation = this.engine.validateCondition(dto.condition);
      if (!validation.valid) {
        throw new BadRequestException(`Invalid condition: ${validation.error}`);
      }
    }

    const policy = await this.prisma.prisma.policy.create({
      data: {
        module: dto.module,
        action: dto.action,
        condition: dto.conditionDsl ? JSON.stringify(dto.conditionDsl) : dto.condition,
        conditionDsl: dto.conditionDsl ?? undefined,
        effect: dto.effect,
        priority: dto.priority,
        description: dto.description ?? null,
        riskLevel: 'medium',
        version: 1,
        tenantId: tenantId ?? null,
      },
    });

    this.resolver.invalidateCache(tenantId);
    return policy;
  }

  async findAll(tenantId?: string) {
    const where: Record<string, unknown> = {};
    if (tenantId) where.tenantId = tenantId;

    return this.prisma.prisma.policy.findMany({
      where,
      orderBy: [{ module: 'asc' }, { action: 'asc' }, { priority: 'desc' }],
    });
  }

  async update(id: string, dto: UpdatePolicyDto, tenantId?: string) {
    // DSL validation on update
    if (dto.conditionDsl) {
      const dslValidation = this.dslEngine.validate(dto.conditionDsl);
      if (!dslValidation.valid) {
        throw new BadRequestException(`Invalid DSL: ${dslValidation.error}`);
      }
    }

    // String condition validation (only if no DSL provided)
    if (dto.condition && !dto.conditionDsl) {
      const validation = this.engine.validateCondition(dto.condition);
      if (!validation.valid) {
        throw new BadRequestException(`Invalid condition: ${validation.error}`);
      }
    }

    const where: Record<string, unknown> = { id };
    if (tenantId) where.tenantId = tenantId;

    const existing = await this.prisma.prisma.policy.findFirst({ where });
    if (!existing) throw new NotFoundException('Policy not found');

    // If DSL is being updated, also update the condition string for consistency
    const data: Record<string, unknown> = { ...dto };
    if (dto.conditionDsl) {
      data.condition = JSON.stringify(dto.conditionDsl);
    }

    const updated = await this.prisma.prisma.policy.update({
      where: { id },
      data,
    });

    this.resolver.invalidateCache(tenantId);
    return updated;
  }

  async remove(id: string, tenantId?: string) {
    const where: Record<string, unknown> = { id };
    if (tenantId) where.tenantId = tenantId;

    const existing = await this.prisma.prisma.policy.findFirst({ where });
    if (!existing) throw new NotFoundException('Policy not found');

    await this.prisma.prisma.policy.delete({ where: { id } });
    this.resolver.invalidateCache(tenantId);
  }
}
