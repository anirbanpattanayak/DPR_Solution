/** Shared API response types */

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export type Effect = "ALLOW" | "DENY";
export type UserRole = "ADMIN" | "USER";
export type UserStatus = "ACTIVE" | "INVITED" | "DISABLED";
