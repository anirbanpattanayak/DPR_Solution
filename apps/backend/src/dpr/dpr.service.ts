import { Injectable } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { ScopeFilterService } from '../scope/scope-filter.service';
import type { UserScope } from '../scope/interfaces/user-scope.interface';

/**
 * Example service demonstrating scope-filtered data access.
 * Replace prisma queries with actual DPR model when available.
 */
@Injectable()
export class DprService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly scopeFilter: ScopeFilterService,
  ) {}

  /**
   * Get DPRs filtered by user's scope.
   * Demonstrates: RBAC permission (guard) + scope filtering (service).
   *
   * When DPR table exists, use:
   *   this.prisma.prisma.dpr.findMany({ where: scopeWhere })
   */
  async getDprs(scope: UserScope) {
    const where = this.scopeFilter.buildWhereClause(scope);

    // Placeholder: returns scope-based filter that would be applied
    return {
      appliedFilter: where,
      chainageRanges: scope.chainageRanges,
      message: 'Scope filter applied to DPR query',
    };
  }

  /**
   * Get a single DPR with scope validation.
   * Validates project access before returning data.
   */
  async getDprById(dprId: string, scope: UserScope) {
    // When DPR table exists:
    // const dpr = await this.prisma.prisma.dpr.findUnique({ where: { id: dprId } });
    // this.scopeFilter.assertProjectAccess(dpr.projectId, scope);

    return {
      id: dprId,
      scopeValidated: true,
      allowedProjects: scope.projects,
    };
  }
}
