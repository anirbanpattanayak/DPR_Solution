import { BadRequestException, Injectable, Logger } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { ScopeCacheService } from './scope-cache.service';
import type { UserScope } from './interfaces/user-scope.interface';

@Injectable()
export class ScopeService {
  private readonly logger = new Logger(ScopeService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: ScopeCacheService,
  ) {}

  /**
   * Get user scope with hierarchy expansion.
   * Project access → includes all sections under that project.
   * Section access → derives parent project automatically.
   * Strategy: UNION of all assigned scopes.
   */
  async getUserScope(userId: string): Promise<UserScope> {
    const cached = await this.cache.get(userId);
    if (cached) {
      this.logger.debug(`Scope cache hit for user ${userId}`);
      return cached;
    }

    const [projectMaps, sectionMaps, chainageMaps] = await Promise.all([
      this.prisma.prisma.userProjectMap.findMany({ where: { userId } }),
      this.prisma.prisma.userSectionMap.findMany({ where: { userId } }),
      this.prisma.prisma.userChainageMap.findMany({ where: { userId } }),
    ]);

    // UNION: merge project IDs from direct assignment + section parent projects
    const projectIds = new Set(projectMaps.map((p) => p.projectId));
    for (const s of sectionMaps) {
      projectIds.add(s.projectId);
    }
    for (const c of chainageMaps) {
      if (c.projectId) projectIds.add(c.projectId as string);
    }

    // Sections: direct assignments + all sections under assigned projects
    const sectionIds = new Set(sectionMaps.map((s) => s.sectionId));

    // Expand: project access → include sections belonging to those projects
    if (projectMaps.length > 0) {
      const expandedSections = await this.prisma.prisma.userSectionMap.findMany({
        where: { projectId: { in: projectMaps.map((p) => p.projectId) } },
        select: { sectionId: true },
      });
      for (const s of expandedSections) {
        sectionIds.add(s.sectionId);
      }
    }

    const scope: UserScope = {
      projects: Array.from(projectIds),
      sections: Array.from(sectionIds),
      chainageRanges: chainageMaps.map((c) => ({
        start: Number(c.startChainage),
        end: Number(c.endChainage),
      })),
    };

    this.cache.set(userId, scope).catch(() => {});
    this.logger.debug(`Scope computed for user ${userId}: ${scope.projects.length} projects, ${scope.sections.length} sections, ${scope.chainageRanges.length} chainage ranges`);
    return scope;
  }

  async assignProject(userId: string, projectId: string) {
    return this.prisma.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: userId } });
      if (!user) throw new BadRequestException('User not found');

      const result = await tx.userProjectMap.create({ data: { userId, projectId } });
      this.cache.invalidate(userId).catch(() => {});
      this.logger.debug(`Project ${projectId} assigned to user ${userId}`);
      return result;
    });
  }

  async assignSection(userId: string, sectionId: string, projectId: string) {
    return this.prisma.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: userId } });
      if (!user) throw new BadRequestException('User not found');

      const result = await tx.userSectionMap.create({
        data: { userId, sectionId, projectId },
      });
      this.cache.invalidate(userId).catch(() => {});
      this.logger.debug(`Section ${sectionId} (project ${projectId}) assigned to user ${userId}`);
      return result;
    });
  }

  async assignChainage(
    userId: string,
    startChainage: number,
    endChainage: number,
    projectId?: string,
    sectionId?: string,
  ) {
    if (startChainage > endChainage) {
      throw new BadRequestException('startChainage must be <= endChainage');
    }

    return this.prisma.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: userId } });
      if (!user) throw new BadRequestException('User not found');

      const result = await tx.userChainageMap.create({
        data: { userId, startChainage, endChainage, projectId, sectionId },
      });
      this.cache.invalidate(userId).catch(() => {});
      this.logger.debug(`Chainage [${startChainage}-${endChainage}] assigned to user ${userId}`);
      return result;
    });
  }
}
