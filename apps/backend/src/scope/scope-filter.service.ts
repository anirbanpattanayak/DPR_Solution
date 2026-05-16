import { ForbiddenException, Injectable, Logger } from '@nestjs/common';

import type { ChainageRange, UserScope } from './interfaces/user-scope.interface';

export interface ScopeWhereClause {
  projectId?: { in: string[] };
  sectionId?: { in: string[] };
  OR?: Array<{ chainage: { gte: number; lte: number } }>;
}

/**
 * Applies scope-based filtering to Prisma queries.
 * Uses UNION strategy: data accessible if it matches ANY assigned scope level.
 */
@Injectable()
export class ScopeFilterService {
  private readonly logger = new Logger(ScopeFilterService.name);

  /**
   * Build Prisma WHERE clause from user scope.
   * Logic:
   * - If only projects assigned → filter by projects (all sections within allowed)
   * - If only sections assigned → filter by sections
   * - If both → UNION (project OR section match)
   * - Chainage ranges applied as DB-level OR conditions
   */
  buildWhereClause(scope: UserScope): ScopeWhereClause {
    const where: ScopeWhereClause = {};

    if (scope.projects.length > 0) {
      where.projectId = { in: scope.projects };
    }

    if (scope.sections.length > 0) {
      where.sectionId = { in: scope.sections };
    }

    if (scope.chainageRanges.length > 0) {
      where.OR = scope.chainageRanges.map((r) => ({
        chainage: { gte: r.start, lte: r.end },
      }));
    }

    this.logger.debug(`Scope WHERE built: ${JSON.stringify(where)}`);
    return where;
  }

  /**
   * Build chainage DB filter as OR conditions.
   * Use directly in Prisma where clause for DB-level filtering.
   */
  buildChainageDbFilter(ranges: ChainageRange[]) {
    if (ranges.length === 0) return undefined;
    return {
      OR: ranges.map((r) => ({
        chainage: { gte: r.start, lte: r.end },
      })),
    };
  }

  /**
   * Check if a chainage value falls within any allowed range.
   */
  isWithinChainageRange(value: number, ranges: ChainageRange[]): boolean {
    if (ranges.length === 0) return true;
    return ranges.some((r) => value >= r.start && value <= r.end);
  }

  /**
   * Validate project access for write operations. Throws if denied.
   */
  assertProjectAccess(projectId: string, scope: UserScope): void {
    if (scope.projects.length === 0) return; // No restriction
    if (!scope.projects.includes(projectId)) {
      this.logger.warn(`Access denied: project ${projectId} not in scope`);
      throw new ForbiddenException('Access denied: project not in scope');
    }
  }

  /**
   * Validate section access for write operations. Throws if denied.
   */
  assertSectionAccess(sectionId: string, scope: UserScope): void {
    if (scope.sections.length === 0) return;
    if (!scope.sections.includes(sectionId)) {
      this.logger.warn(`Access denied: section ${sectionId} not in scope`);
      throw new ForbiddenException('Access denied: section not in scope');
    }
  }

  /**
   * Validate chainage access for write operations. Throws if denied.
   */
  assertChainageAccess(chainage: number, scope: UserScope): void {
    if (scope.chainageRanges.length === 0) return;
    if (!this.isWithinChainageRange(chainage, scope.chainageRanges)) {
      this.logger.warn(`Access denied: chainage ${chainage} not in allowed ranges`);
      throw new ForbiddenException('Access denied: chainage not in allowed range');
    }
  }

  /**
   * Full write validation: project + section + chainage.
   */
  assertWriteAccess(
    scope: UserScope,
    data: { projectId?: string; sectionId?: string; chainage?: number },
  ): void {
    if (data.projectId) this.assertProjectAccess(data.projectId, scope);
    if (data.sectionId) this.assertSectionAccess(data.sectionId, scope);
    if (data.chainage !== undefined) this.assertChainageAccess(data.chainage, scope);
  }
}
