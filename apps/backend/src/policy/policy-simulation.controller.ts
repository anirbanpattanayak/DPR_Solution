import { Body, Controller, ForbiddenException, Post, Req, UseFilters, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';
import { successResponse } from '../common/interfaces/api-response.interface';
import { PolicyDebugService } from './policy-debug.service';
import { SimulateAccessDto } from './dto/simulate-access.dto';
import { PolicyExceptionFilter } from './filters/policy-exception.filter';

/**
 * Policy Simulation Controller — admin-only, rate-limited.
 * Evaluates policies against simulated context without real enforcement.
 */
@Controller('v1/policy')
@UseGuards(JwtAuthGuard)
@UseFilters(PolicyExceptionFilter)
export class PolicySimulationController {
  constructor(
    private readonly debugService: PolicyDebugService,
    private readonly prisma: PrismaService,
  ) {}

  @Post('simulate')
  @Throttle({ default: { ttl: 60000, limit: 10 } })
  async simulate(@Body() dto: SimulateAccessDto, @Req() req: any) {
    if (req.user?.role !== 'ADMIN') {
      throw new ForbiddenException('Policy simulation requires ADMIN role');
    }

    const targetUser = await this.prisma.prisma.user.findUnique({
      where: { id: dto.userId },
      select: { id: true, role: true, companyId: true },
    }) as { id: string; role: string; companyId: string | null } | null;

    if (!targetUser) {
      throw new ForbiddenException('Target user not found');
    }

    const result = await this.debugService.simulateAccess({
      user: { id: targetUser.id, role: targetUser.role, companyId: targetUser.companyId },
      resource: { ...dto.resource },
      permission: dto.permission,
    });

    return successResponse(result, 'Policy simulation complete');
  }
}
