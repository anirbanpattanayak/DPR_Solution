import { SetMetadata } from '@nestjs/common';

export const SKIP_TENANT_GUARD = 'skipTenantGuard';

/** Mark a controller or route as exempt from tenant isolation enforcement. */
export const SkipTenantGuard = () => SetMetadata(SKIP_TENANT_GUARD, true);
