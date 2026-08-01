export interface PageResult<T> {
  readonly items: ReadonlyArray<T>;
  readonly page: number;
  readonly pageSize: number;
  readonly total: number;
  readonly totalPages: number;
}

export interface AdminUserRow {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly role: "REPORTER" | "ADMINISTRATOR";
  readonly emailVerified: boolean;
  readonly disabled: boolean;
  readonly reportCount: number;
  readonly activeSessionCount: number;
  readonly createdAt: string;
}

export interface AuditLogRow {
  readonly id: string;
  readonly action: string;
  readonly targetType: string;
  readonly targetId: string;
  readonly actorName: string | null;
  readonly actorEmail: string | null;
  readonly reportReference: string | null;
  readonly correlationId: string;
  readonly createdAt: string;
}

export interface AdminStore {
  listUsers(page: number, pageSize: number): Promise<PageResult<AdminUserRow>>;
  listAuditLogs(page: number, pageSize: number): Promise<PageResult<AuditLogRow>>;
}
