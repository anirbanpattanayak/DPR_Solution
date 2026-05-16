export interface AuditStats {
  total: number;
  allowed: number;
  denied: number;
  byModule: { module: string; count: number }[];
}

export interface AccessSummary {
  mostDeniedPermissions: { permission: string; count: number }[];
  mostActiveUsers: { userId: string; requestCount: number }[];
}
