import { formatLocales } from "@/i18n/config";

import { enumLabel } from "@/i18n/labels";
import { getTranslations, getLocale } from "@/i18n/server";
import type { DataTableColumn } from "@/components/data-display/data-table";
import { DataTable } from "@/components/data-display/data-table";
import { ServerPagination } from "@/components/data-display/server-pagination";
import { Badge } from "@/components/ui/badge";
import { requireAdministrator } from "@/application/identity/get-principal";
import type { AdminUserRow } from "@/application/ports/admin-store";
import { container } from "@/composition/container";
import { formatAdminDate, parsePagination } from "@/lib/pagination";

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ page?: string; pageSize?: string }> }) {
  const t = await getTranslations();
  const formatLocale = formatLocales[await getLocale()];
  const columns: ReadonlyArray<DataTableColumn<AdminUserRow>> = [
  { key: "user", header: t("User"), cell: (user) => <div><p className="font-semibold">{user.name}</p><p className="mt-1 text-xs text-muted-foreground">{user.email}</p></div> },
  { key: "role", header: t("Role"), cell: (user) => <Badge variant={user.role === "ADMINISTRATOR" ? "default" : "muted"}>{enumLabel(user.role, t)}</Badge> },
  { key: "verification", header: t("Email"), cell: (user) => <Badge variant={user.emailVerified ? "success" : "warning"}>{user.emailVerified ? t("Verified") : t("Unverified")}</Badge> },
  { key: "status", header: t("Account"), cell: (user) => <Badge variant={user.disabled ? "danger" : "success"}>{user.disabled ? t("Disabled") : t("Active")}</Badge> },
  { key: "reports", header: t("Reports"), cell: (user) => user.reportCount.toLocaleString(formatLocale) },
  { key: "sessions", header: t("Sessions"), cell: (user) => user.activeSessionCount.toLocaleString(formatLocale) },
  { key: "created", header: t("Joined"), cell: (user) => <span className="whitespace-nowrap text-muted-foreground">{formatAdminDate(user.createdAt, formatLocale)}</span> },
];

  const principal = await requireAdministrator();
  const pagination = parsePagination(await searchParams);
  const result = await container.admin.listUsers(principal, pagination.page, pagination.pageSize);
  return <div className="space-y-6"><div><p className="text-sm font-semibold text-primary">{t("System directory")}</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">{t("Users")}</h1><p className="mt-2 text-sm text-muted-foreground">{t("All reporter and administrator accounts, verification states, sessions, and report totals.")}</p></div><DataTable columns={columns} rows={result.items} emptyMessage={t("No users were found.")} /><ServerPagination basePath="/admin/users" {...result} /></div>;
}
