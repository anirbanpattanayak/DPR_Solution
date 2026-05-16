import { Injectable } from '@nestjs/common';

import { UserRolesService } from '../user-roles/user-roles.service';

/**
 * Resolves permissions for a given user context.
 * Abstraction layer between guard and data access.
 * Prep for ABAC: will accept resource context in Phase 3.
 */
@Injectable()
export class PermissionResolverService {
  constructor(private readonly userRolesService: UserRolesService) {}

  /**
   * Resolve whether a user has a specific permission.
   * Future: accept resource/context params for ABAC evaluation.
   */
  async hasPermission(userId: string, permission: string): Promise<boolean> {
    const permissions = await this.userRolesService.getUserPermissions(userId);
    return permissions.includes(permission);
  }

  /**
   * Get all resolved permissions for a user.
   * Attaches to request for downstream use.
   */
  async resolvePermissions(userId: string): Promise<string[]> {
    return this.userRolesService.getUserPermissions(userId);
  }
}
