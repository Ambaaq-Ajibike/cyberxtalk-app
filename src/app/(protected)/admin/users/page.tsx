import type { DataTableColumn } from "@/components/data-display/data-table";
import { DataTable } from "@/components/data-display/data-table";
import { ServerPagination } from "@/components/data-display/server-pagination";
import { Badge } from "@/components/ui/badge";
import { requireAdministrator } from "@/application/identity/get-principal";
import type { AdminUserRow } from "@/application/ports/admin-store";
import { container } from "@/composition/container";
import { formatAdminDate, humanize, parsePagination } from "@/lib/pagination";

const columns: ReadonlyArray<DataTableColumn<AdminUserRow>> = [
  { key: "user", header: "User", cell: (user) => <div><p className="font-semibold">{user.name}</p><p className="mt-1 text-xs text-muted-foreground">{user.email}</p></div> },
  { key: "role", header: "Role", cell: (user) => <Badge variant={user.role === "ADMINISTRATOR" ? "default" : "muted"}>{humanize(user.role)}</Badge> },
  { key: "verification", header: "Email", cell: (user) => <Badge variant={user.emailVerified ? "success" : "warning"}>{user.emailVerified ? "Verified" : "Unverified"}</Badge> },
  { key: "status", header: "Account", cell: (user) => <Badge variant={user.disabled ? "danger" : "success"}>{user.disabled ? "Disabled" : "Active"}</Badge> },
  { key: "reports", header: "Reports", cell: (user) => user.reportCount.toLocaleString() },
  { key: "sessions", header: "Sessions", cell: (user) => user.activeSessionCount.toLocaleString() },
  { key: "created", header: "Joined", cell: (user) => <span className="whitespace-nowrap text-muted-foreground">{formatAdminDate(user.createdAt)}</span> },
];

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ page?: string; pageSize?: string }> }) {
  const principal = await requireAdministrator();
  const pagination = parsePagination(await searchParams);
  const result = await container.admin.listUsers(principal, pagination.page, pagination.pageSize);
  return <div className="space-y-6"><div><p className="text-sm font-semibold text-primary">System directory</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">Users</h1><p className="mt-2 text-sm text-muted-foreground">All reporter and administrator accounts, verification states, sessions, and report totals.</p></div><DataTable columns={columns} rows={result.items} emptyMessage="No users were found." /><ServerPagination basePath="/admin/users" {...result} /></div>;
}
