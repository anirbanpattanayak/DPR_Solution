import { SetMetadata } from '@nestjs/common';

import { PERMISSION_KEY, type PermissionKey } from '../constants/permissions.constants';

/**
 * Decorator to mark a route handler as requiring a specific permission.
 * Used in conjunction with PermissionGuard.
 */
export const RequirePermission = (permission: PermissionKey) =>
  SetMetadata(PERMISSION_KEY, permission);
