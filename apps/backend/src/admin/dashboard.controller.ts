import { Controller, ForbiddenException, Get, Req, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';
import { successResponse } from '../common/interfaces/api-response.interface';

interface AuthenticatedRequest {
  user: { role: string; tenantId?: string };
  tenantId?: string;
}

interface GroupByResult {
  module?: string;
  action?: string;
  userId?: string | null;
  _count: { id: number };
}

@Controller('v1/admin')
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('audit/stats')
  async auditStats(@Req() req: AuthenticatedRequest) {
    this.assertAdmin(req);
    const tenantId = req.tenantId ?? req.user.tenantId;
    const where: Record<string, unknown> = tenantId ? { tenantId } : {};
    const db = this.prisma.prisma.auditLog as unknown as {
      count(args: Record<string, unknown>): Promise<number>;
      groupBy(args: Record<string, unknown>): Promise<GroupByResult[]>;
    };

    const [total, allowed, denied, byModule] = await Promise.all([
      db.count({ where }),
      db.count({ where: { ...where, decision: 'ALLOW' } }),
      db.count({ where: { ...where, decision: 'DENY' } }),
      db.groupBy({ by: ['module'], where, _count: { id: true }, orderBy: { _count: { id: 'desc' } }, take: 10 }),
    ]);

    return successResponse({
      total,
      allowed,
      denied,
      byModule: byModule.map((m) => ({ module: m.module, count: m._count.id })),
    }, 'Audit stats retrieved');
  }

  @Get('access-summary')
  async accessSummary(@Req() req: AuthenticatedRequest) {
    this.assertAdmin(req);
    const tenantId = req.tenantId ?? req.user.tenantId;
    const where: Record<string, unknown> = tenantId ? { tenantId } : {};
    const db = this.prisma.prisma.auditLog as unknown as {
      groupBy(args: Record<string, unknown>): Promise<GroupByResult[]>;
    };

    const [mostDenied, mostActive] = await Promise.all([
      db.groupBy({ by: ['module', 'action'], where: { ...where, decision: 'DENY' }, _count: { id: true }, orderBy: { _count: { id: 'desc' } }, take: 10 }),
      db.groupBy({ by: ['userId'], where: { ...where, userId: { not: null } }, _count: { id: true }, orderBy: { _count: { id: 'desc' } }, take: 10 }),
    ]);

    return successResponse({
      mostDeniedPermissions: mostDenied.map((d) => ({ permission: `${d.module}.${d.action}`, count: d._count.id })),
      mostActiveUsers: mostActive.map((u) => ({ userId: u.userId, requestCount: u._count.id })),
    }, 'Access summary retrieved');
  }

  private assertAdmin(req: AuthenticatedRequest): void {
    if (req.user.role !== 'ADMIN') {
      throw new ForbiddenException('Admin access required');
    }
  }
}
