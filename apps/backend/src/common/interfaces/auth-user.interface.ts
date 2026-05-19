/**
 * Authenticated user attached to request by JwtStrategy.
 * All guards and decorators MUST use this interface.
 */
export interface AuthUser {
  id: string;
  email: string;
  role: string;
  tenantId: string | null;
}
