import type { DataTableColumn } from "@/components/data-display/data-table";
import { DataTable } from "@/components/data-display/data-table";
import { ServerPagination } from "@/components/data-display/server-pagination";
import { requireAdministrator } from "@/application/identity/get-principal";
import type { AuditLogRow } from "@/application/ports/admin-store";
import { container } from "@/composition/container";
import { formatAdminDate, humanize, parsePagination } from "@/lib/pagination";

const columns: ReadonlyArray<DataTableColumn<AuditLogRow>> = [
  { key: "action", header: "Action", cell: (event) => <span className="font-semibold">{humanize(event.action)}</span> },
  { key: "actor", header: "Actor", cell: (event) => <div><p>{event.actorName ?? "System"}</p>{event.actorEmail ? <p className="mt-1 text-xs text-muted-foreground">{event.actorEmail}</p> : null}</div> },
  { key: "target", header: "Target", cell: (event) => <div><p>{humanize(event.targetType)}</p><p className="mt-1 max-w-40 truncate font-mono text-xs text-muted-foreground" title={event.targetId}>{event.targetId}</p></div> },
  { key: "report", header: "Report", cell: (event) => event.reportReference ?? "—" },
  { key: "correlation", header: "Correlation ID", cell: (event) => <span className="block max-w-40 truncate font-mono text-xs text-muted-foreground" title={event.correlationId}>{event.correlationId}</span> },
  { key: "time", header: "Time", cell: (event) => <span className="whitespace-nowrap text-muted-foreground">{formatAdminDate(event.createdAt)}</span> },
];

export default async function AdminLogsPage({ searchParams }: { searchParams: Promise<{ page?: string; pageSize?: string }> }) {
  const principal = await requireAdministrator();
  const pagination = parsePagination(await searchParams);
  const result = await container.admin.listAuditLogs(principal, pagination.page, pagination.pageSize);
  return <div className="space-y-6"><div><p className="text-sm font-semibold text-primary">System traceability</p><h1 className="mt-1 text-3xl font-semibold tracking-tight">Audit logs</h1><p className="mt-2 text-sm text-muted-foreground">Immutable security and business events recorded across the platform.</p></div><DataTable columns={columns} rows={result.items} emptyMessage="No audit events have been recorded." /><ServerPagination basePath="/admin/logs" {...result} /></div>;
}
