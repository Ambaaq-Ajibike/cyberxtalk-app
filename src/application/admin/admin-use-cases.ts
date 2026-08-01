import type { AuthenticatedPrincipal } from "@/domain/identity/principal";
import { ApplicationError } from "@/domain/shared/application-error";
import type { AdminStore, AdminUserRow, AuditLogRow, PageResult } from "@/application/ports/admin-store";

export class AdminUseCases {
  constructor(private readonly store: AdminStore) {}

  listUsers(principal: AuthenticatedPrincipal, page: number, pageSize: number): Promise<PageResult<AdminUserRow>> {
    assertAdmin(principal);
    return this.store.listUsers(page, pageSize);
  }

  listAuditLogs(principal: AuthenticatedPrincipal, page: number, pageSize: number): Promise<PageResult<AuditLogRow>> {
    assertAdmin(principal);
    return this.store.listAuditLogs(page, pageSize);
  }
}

function assertAdmin(principal: AuthenticatedPrincipal) {
  if (principal.role !== "ADMINISTRATOR") throw new ApplicationError("FORBIDDEN", "Administrator access is required.");
}
