export type ColorToken = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export interface StatusConfig {
  readonly label: string;
  readonly colorToken: ColorToken;
  /** Material Symbols icon name. */
  readonly icon: string;
  /** Position in the spool timeline. */
  readonly order: number;
}

export type SortDirection = 'asc' | 'desc';

export interface ListSort {
  readonly field: string;
  readonly direction: SortDirection;
}

export interface ListQuery<TFilter = Record<string, unknown>> {
  /** 0-based page index. */
  readonly page: number;
  readonly pageSize: number;
  readonly sort?: ListSort;
  readonly search?: string;
  readonly filters?: Partial<TFilter>;
}

export interface Page<T> {
  readonly items: readonly T[];
  readonly total: number;
}

export type AppErrorCode =
  | 'NOT_FOUND'
  | 'VALIDATION'
  | 'CONFLICT'
  | 'FORBIDDEN'
  | 'UNAUTHORIZED'
  | 'RULE_VIOLATION'
  | 'UNKNOWN';

export interface AppError {
  readonly code: AppErrorCode;
  readonly message: string;
  readonly details?: unknown;
}

export interface RuleResult {
  readonly allowed: boolean;
  readonly reason?: string;
}

export interface Breadcrumb {
  readonly label: string;
  readonly link?: readonly string[];
}

export interface AuditFields {
  readonly id: string;
  readonly organizationId: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}
