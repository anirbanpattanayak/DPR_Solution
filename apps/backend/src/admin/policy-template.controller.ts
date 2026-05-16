import { Body, Controller, ForbiddenException, Get, Post, Query, Req, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';
import { PolicyDslValidator } from '../policy/policy-dsl.validator';
import { successResponse } from '../common/interfaces/api-response.interface';

interface CreateTemplateDto {
  name: string;
  description?: string;
  category?: string;
  conditionDsl: Record<string, unknown>;
  module?: string;
  action?: string;
}

interface AuthenticatedRequest {
  user: { role: string; tenantId?: string };
  tenantId?: string;
}

@Controller('v1/admin/policy-templates')
@UseGuards(JwtAuthGuard)
export class PolicyTemplateController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly dslValidator: PolicyDslValidator,
  ) {}

  @Get()
  async findAll(@Req() req: AuthenticatedRequest, @Query('category') category?: string) {
    this.assertAdmin(req);
    const tenantId = req.tenantId ?? req.user.tenantId;

    const where: Record<string, unknown> = {};
    if (tenantId) where.tenantId = tenantId;
    if (category) where.category = category;

    const templates = await this.prisma.prisma.policyTemplate.findMany({ where, orderBy: { createdAt: 'desc' } });
    return successResponse(templates, 'Templates retrieved');
  }

  @Post()
  async create(@Body() dto: CreateTemplateDto, @Req() req: AuthenticatedRequest) {
    this.assertAdmin(req);
    const tenantId = req.tenantId ?? req.user.tenantId;

    this.dslValidator.assertValid(dto.conditionDsl);

    const template = await this.prisma.prisma.policyTemplate.create({
      data: {
        name: dto.name,
        description: dto.description ?? null,
        category: dto.category ?? null,
        conditionDsl: dto.conditionDsl as unknown as Record<string, unknown>,
        module: dto.module ?? null,
        action: dto.action ?? null,
        tenantId: tenantId ?? null,
      },
    });

    return successResponse(template, 'Template created');
  }

  private assertAdmin(req: AuthenticatedRequest): void {
    if (req.user.role !== 'ADMIN') {
      throw new ForbiddenException('Admin access required');
    }
  }
}
