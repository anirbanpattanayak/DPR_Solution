/**
 * Permission modules represent feature domains in the system.
 * Each module groups related actions together.
 */
export const PERMISSION_MODULES = {
  DPR: 'dpr',
  ACTIVITY: 'activity',
  USER: 'user',
  ROLE: 'role',
  PERMISSION: 'permission',
  POLICY: 'policy',
  TENANT: 'tenant',
} as const;

/**
 * Permission actions represent operations that can be performed.
 */
export const PERMISSION_ACTIONS = {
  CREATE: 'create',
  EDIT: 'edit',
  SUBMIT: 'submit',
  APPROVE: 'approve',
  DELETE: 'delete',
  UPDATE: 'update',
  VIEW: 'view',
  ASSIGN_ROLE: 'assign_role',
  ASSIGN: 'assign',
} as const;

/**
 * Pre-defined permission keys following module.action pattern.
 * Used as the single source of truth for guard decorators.
 */
export const PERMISSIONS = {
  // DPR module
  DPR_CREATE: `${PERMISSION_MODULES.DPR}.${PERMISSION_ACTIONS.CREATE}`,
  DPR_EDIT: `${PERMISSION_MODULES.DPR}.${PERMISSION_ACTIONS.EDIT}`,
  DPR_SUBMIT: `${PERMISSION_MODULES.DPR}.${PERMISSION_ACTIONS.SUBMIT}`,
  DPR_APPROVE: `${PERMISSION_MODULES.DPR}.${PERMISSION_ACTIONS.APPROVE}`,
  DPR_DELETE: `${PERMISSION_MODULES.DPR}.${PERMISSION_ACTIONS.DELETE}`,
  // Activity module
  ACTIVITY_CREATE: `${PERMISSION_MODULES.ACTIVITY}.${PERMISSION_ACTIONS.CREATE}`,
  ACTIVITY_UPDATE: `${PERMISSION_MODULES.ACTIVITY}.${PERMISSION_ACTIONS.UPDATE}`,
  // User module
  USER_CREATE: `${PERMISSION_MODULES.USER}.${PERMISSION_ACTIONS.CREATE}`,
  USER_ASSIGN_ROLE: `${PERMISSION_MODULES.USER}.${PERMISSION_ACTIONS.ASSIGN_ROLE}`,
  // Role management
  ROLE_CREATE: `${PERMISSION_MODULES.ROLE}.${PERMISSION_ACTIONS.CREATE}`,
  ROLE_VIEW: `${PERMISSION_MODULES.ROLE}.${PERMISSION_ACTIONS.VIEW}`,
  ROLE_ASSIGN: `${PERMISSION_MODULES.ROLE}.${PERMISSION_ACTIONS.ASSIGN}`,
  // Permission management
  PERMISSION_CREATE: `${PERMISSION_MODULES.PERMISSION}.${PERMISSION_ACTIONS.CREATE}`,
  PERMISSION_VIEW: `${PERMISSION_MODULES.PERMISSION}.${PERMISSION_ACTIONS.VIEW}`,
  // Policy management
  POLICY_CREATE: `${PERMISSION_MODULES.POLICY}.${PERMISSION_ACTIONS.CREATE}`,
  POLICY_VIEW: `${PERMISSION_MODULES.POLICY}.${PERMISSION_ACTIONS.VIEW}`,
  // Tenant management
  TENANT_CREATE: `${PERMISSION_MODULES.TENANT}.${PERMISSION_ACTIONS.CREATE}`,
  TENANT_VIEW: `${PERMISSION_MODULES.TENANT}.${PERMISSION_ACTIONS.VIEW}`,
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

/** Metadata key for storing required permission on route handlers */
export const PERMISSION_KEY = 'required_permission';
