import { formatLocales } from "@/i18n/config";

import { enumLabel } from "@/i18n/labels";
import { getTranslations, getLocale } from "@/i18n/server";
import type { DataTableColumn } from "@/components/data-display/data-table";
import { DataTable } from "@/components/data-display/data-table";
import { ServerPagination } from "@/components/data-display/server-pagination";
import { requireAdministrator } from "@/application/identity/get-principal";
import type { AuditLogRow } from "@/application/ports/admin-store";
import { container } from "@/composition/container";
import { formatAdminDate, parsePagination } from "@/lib/pagination";

export default async function AdminLogsPage({ searchParams }: { searchParams: Promise<{ page?: string; pageSize?: string }> }) {
  const t = await getTranslations();
  const formatLocale = formatLocales[await getLocale()];
  const columns: ReadonlyArray<DataTableColumn<AuditLogRow>> = [
  { key: "action", header: t("Action"), cell: (event) => <span className="font-semibold">{enumLabel(event.action, t)}</span> },
  { key: "actor", header: t("Actor"), cell: (event) => <div><p>{event.actorName ?? t("System")}</p>{event.actorEmail ? <p className="mt-1 text-xs text-muted-foreground">{event.actorEmail}</p> : null}</div> },
  { key: "target", header: t("Target"), cell: (event) => <div><p>{enumLabel(event.targetType, t)}</p><p className="mt-1 max-w-40 truncate font-mono text-xs text-muted-foreground" title={event.targetId}>{event.targetId}</p></div> },
  { key: "report", header: t("Report"), cell: (event) => event.reportReference ?? "—" },
  { key: "correlation", header: t("Correlation ID"), cell: (event) => <span className="block max-w-40 truncate font-mono text-xs text-muted-foreground" title={event.correlationId}>{event.correlationId}</span> },
  { key: "time", header: t("Time"), cell: (event) => <span className="whitespace-nowrap text-muted-foreground">{formatAdminDate(event.createdAt, formatLocale)}</span> },
];

  const principal = await requireAdministrator();
  const pagination = parsePagination(await searchParams);
  const result = await container.admin.listAuditLogs(principal, pagination.page, pagination.pageSize);
  return <div className="space-y-6"><div><p className="text-sm font-semibold text-primary">{t("System traceability")}</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">{t("Audit logs")}</h1><p className="mt-2 text-sm text-muted-foreground">{t("Immutable security and business events recorded across the platform.")}</p></div><DataTable columns={columns} rows={result.items} emptyMessage={t("No audit events have been recorded.")} /><ServerPagination basePath="/admin/logs" {...result} /></div>;
}
