"use client";
import { enumLabel } from "@/i18n/labels";
import { errorMessage } from "@/i18n/errors";
import { useTranslations, useFormatLocale } from "@/i18n/client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Clock3, Files, ShieldAlert, Users } from "lucide-react";
import type { AdminOverview as AdminOverviewData } from "@/application/ports/report-store";
import { apiClient } from "@/services/api-client";
import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/feedback/async-state";
import { ReportItems } from "@/features/reports/report-list";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DataTable, type DataTableColumn } from "@/components/data-display/data-table";

const chartColors = ["#06b6d4", "#3b82f6", "#f59e0b", "#22c55e", "#ef4444", "#a78bfa"];
const legendDotClasses = ["bg-primary", "bg-secondary", "bg-warning", "bg-success", "bg-danger", "bg-violet-400"];
type AuditPreviewRow = AdminOverviewData["recentAuditEvents"][number];

export function AdminOverview() {
  const t = useTranslations();
  const formatLocale = useFormatLocale();
  const auditColumns: ReadonlyArray<DataTableColumn<AuditPreviewRow>> = [
  { key: "action", header: t("Action"), cell: (event) => <span className="font-medium">{enumLabel(event.action, t)}</span> },
  { key: "actor", header: t("Actor"), cell: (event) => <span className="text-muted-foreground">{event.actorName ?? t("System")}</span> },
  { key: "target", header: t("Target"), cell: (event) => <span className="text-muted-foreground">{enumLabel(event.targetType, t)}</span> },
  { key: "report", header: t("Report"), cell: (event) => event.reportReference ?? "—" },
  { key: "time", header: t("Time"), cell: (event) => <span className="whitespace-nowrap text-muted-foreground">{formatDateTime(event.createdAt, formatLocale)}</span> },
];

  const query = useQuery({ queryKey: ["admin", "overview"], queryFn: () => apiClient.get<AdminOverviewData>("/api/v1/admin/overview") });
  if (query.isLoading) return <DashboardSkeleton />;
  if (query.isError) return <ErrorState message={errorMessage(query.error, t)} onRetry={() => void query.refetch()} />;
  if (!query.data) return null;
  const { metrics } = query.data;
  const cards = [
    { label: t("Total reports"), value: metrics.totalReports, icon: Files, tone: "text-primary bg-primary/10" },
    { label: t("Pending review"), value: metrics.pendingReview, icon: Clock3, tone: "text-warning bg-warning/10" },
    { label: t("Active cases"), value: metrics.active, icon: ShieldAlert, tone: "text-secondary bg-secondary/10" },
    { label: t("Failed processing"), value: metrics.failed, icon: AlertTriangle, tone: "text-danger bg-danger/10" },
    { label: t("Resolved"), value: metrics.resolved, icon: CheckCircle2, tone: "text-success bg-success/10" },
    { label: t("Reporters"), value: metrics.reporters, icon: Users, tone: "text-primary bg-primary/10" },
  ] as const;
  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {cards.map(({ label, value, icon: Icon, tone }) => (
          <Card key={label} className="p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-sm text-muted-foreground">{label}</p><p className="mt-3 text-3xl font-semibold">{value.toLocaleString(formatLocale)}</p></div><span className={cn("grid size-10 place-items-center rounded-lg", tone)}><Icon className="size-5" /></span></div></Card>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.4fr_0.6fr]">
        <Card className="p-5 sm:p-6"><h2 className="text-lg font-semibold">{t("Report submissions")}</h2><p className="mt-1 text-sm text-muted-foreground">{t("Daily submissions over the last 14 days")}</p><LineChart points={query.data.dailySubmissions} /></Card>
        <Card className="p-5 sm:p-6"><h2 className="text-lg font-semibold">{t("Status distribution")}</h2><p className="mt-1 text-sm text-muted-foreground">{t("Current report workload")}</p><PieChart values={query.data.statusDistribution} /></Card>
      </div>
      <section>
        <div className="mb-4 flex items-center justify-between gap-4"><div><h2 className="text-xl font-semibold">{t("Audit activity")}</h2><span className="text-xs text-muted-foreground">{t("Latest 10 events")}</span></div><Link href="/admin/logs" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>{t("View all logs")}</Link></div>
        <DataTable columns={auditColumns} rows={query.data.recentAuditEvents} emptyMessage={t("No audit events recorded yet.")} />
      </section>
      <section><div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-semibold">{t("Recently updated reports")}</h2><Link href="/admin/reports" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>{t("View queue")}</Link></div><ReportItems reports={query.data.recentReports} admin /></section>
    </div>
  );
}

function LineChart({ points }: { points: AdminOverviewData["dailySubmissions"] }) {
  const t = useTranslations();
  const formatLocale = useFormatLocale();
  const width = 720, height = 230, padding = 28;
  const max = Math.max(1, ...points.map((point) => point.count));
  const coordinates = points.map((point, index) => ({ ...point, x: padding + (index * (width - padding * 2)) / Math.max(1, points.length - 1), y: height - padding - (point.count / max) * (height - padding * 2) }));
  return <div className="mt-6 overflow-x-auto"><svg viewBox={`0 0 ${width} ${height}`} className="min-w-[620px]" role="img" aria-label={t("Daily report submissions line chart")}><line x1={padding} y1={height-padding} x2={width-padding} y2={height-padding} stroke="#334155" /><polyline points={coordinates.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke="#06b6d4" strokeWidth="3" strokeLinejoin="round" />{coordinates.map((p) => <g key={p.date}><circle cx={p.x} cy={p.y} r="4" fill="#0b1120" stroke="#06b6d4" strokeWidth="3"><title>{p.date}: {p.count}</title></circle></g>)}</svg><div className="flex justify-between px-4 text-xs text-muted-foreground"><span>{points[0]?.date ? formatShortDate(points[0].date, formatLocale) : ""}</span><span>{points.at(-1)?.date ? formatShortDate(points.at(-1)!.date, formatLocale) : ""}</span></div></div>;
}

function PieChart({ values }: { values: AdminOverviewData["statusDistribution"] }) {
  const t = useTranslations();
  const total = values.reduce((sum, item) => sum + item.count, 0) || 1;
  const segments = values.map((item, index) => ({
    ...item,
    length: (item.count / total) * 100,
    offset: -values.slice(0, index).reduce((sum, entry) => sum + (entry.count / total) * 100, 0),
    color: chartColors[index % chartColors.length] ?? "#06b6d4",
  }));
  return <div className="mt-6 flex flex-col items-center gap-5 sm:flex-row xl:flex-col 2xl:flex-row"><svg viewBox="0 0 42 42" className="size-44 -rotate-90" role="img" aria-label={t("Report status distribution pie chart")}><circle cx="21" cy="21" r="15.9155" fill="transparent" stroke="#1f2937" strokeWidth="8" />{segments.map((item) => <circle key={item.status} cx="21" cy="21" r="15.9155" fill="transparent" stroke={item.color} strokeWidth="8" strokeDasharray={`${item.length} ${100-item.length}`} strokeDashoffset={item.offset}><title>{enumLabel(item.status, t)}: {item.count}</title></circle>)}</svg><div className="grid gap-2 text-sm">{values.slice(0,6).map((item,index)=><div key={item.status} className="flex items-center gap-2"><span className={cn("size-2.5 rounded-full", legendDotClasses[index % legendDotClasses.length] ?? "bg-primary")} /><span className="text-muted-foreground">{enumLabel(item.status, t)}</span><span className="ml-auto font-semibold">{item.count}</span></div>)}</div></div>;
}

function DashboardSkeleton() { return <div className="space-y-6"><div className="grid gap-4 sm:grid-cols-3">{Array.from({length:6},(_,i)=><Card key={i} className="h-28 animate-pulse bg-muted/50" />)}</div><div className="grid gap-6 xl:grid-cols-2"><Card className="h-80 animate-pulse bg-muted/50"/><Card className="h-80 animate-pulse bg-muted/50"/></div></div>; }
function formatDateTime(value: string, formatLocale: string) { return new Intl.DateTimeFormat(formatLocale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)); }
function formatShortDate(value: string, formatLocale: string) { return new Intl.DateTimeFormat(formatLocale, { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`)); }
