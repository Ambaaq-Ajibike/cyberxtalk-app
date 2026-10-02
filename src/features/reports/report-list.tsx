"use client";
import { errorMessage } from "@/i18n/errors";
import { useTranslations, useFormatLocale } from "@/i18n/client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { useReports } from "@/hooks/use-reports";
import { LoadingState, EmptyState, ErrorState } from "@/components/feedback/async-state";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/features/reports/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ReportStatus } from "@/domain/reporting/report-types";
import type { ReportSummary } from "@/application/ports/report-store";

export function ReportList({
  admin = false,
  status,
}: {
  admin?: boolean;
  status?: ReportStatus;
}) {
  const t = useTranslations();
  const [view, setView] = useState<"current" | "archive">("current");
  const selectedStatus = status ?? (view === "archive" ? "ARCHIVED" : undefined);
  return <div className="space-y-5">
    {!status ? <div className="flex gap-2" aria-label={t("Report view")}>
      <Button variant={view === "current" ? "default" : "outline"} onClick={() => setView("current")}>{t("Current reports")}</Button>
      <Button variant={view === "archive" ? "default" : "outline"} onClick={() => setView("archive")}>{t("Archive")}</Button>
    </div> : null}
    <ReportResults key={selectedStatus ?? "current"} admin={admin} status={selectedStatus} />
  </div>;
}

function ReportResults({ admin, status }: { admin: boolean; status: ReportStatus | undefined }) {
  const t = useTranslations();
  const [cursors, setCursors] = useState<Array<string | undefined>>([undefined]);
  const query = useReports(status, cursors.at(-1));
  if (query.isLoading) return <LoadingState label={t("Loading reports…")} />;
  if (query.isError) {
    return (
      <ErrorState
        message={errorMessage(query.error, t)}
        onRetry={() => void query.refetch()}
      />
    );
  }
  if (!query.data?.items.length) {
    return (
      <EmptyState
        title={status === "ARCHIVED" ? t("No archived reports") : admin ? t("No reports in this queue") : t("You have no reports yet")}
        description={
          admin
            ? t("Reports will appear here when they reach this review state.")
            : t("Start a report using text or voice and it will appear here.")
        }
      />
    );
  }
  return <div className="space-y-4">
    <ReportItems reports={query.data.items} admin={admin} />
    <div className="flex items-center gap-3">
      <Button variant="outline" disabled={cursors.length === 1} onClick={() => setCursors((items) => items.slice(0, -1))}>{t("Previous")}</Button>
      <span className="text-sm">{t("Page")}{" "}{cursors.length}</span>
      <Button variant="outline" disabled={!query.data.nextCursor} onClick={() => setCursors((items) => [...items, query.data?.nextCursor ?? undefined])}>{t("Next")}</Button>
    </div>
  </div>;
}

export function ReportItems({
  reports,
  admin = false,
}: {
  reports: ReadonlyArray<ReportSummary>;
  admin?: boolean;
}) {
  const t = useTranslations();
  const formatLocale = useFormatLocale();
  return (
    <div className="space-y-3">
      {reports.map((report) => (
        <Card key={report.id} className="p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold">{report.reference}</p>
                <StatusBadge status={report.status} />
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {report.reporter
                  ? `${report.reporter.name} · ${report.reporter.email}`
                  : report.narrativeChannel === "VOICE"
                    ? t("Voice report")
                    : t("Text report")}
                {" · "}
                {new Intl.DateTimeFormat(formatLocale, {
                  dateStyle: "medium",
                  timeStyle: "short",
                }).format(new Date(report.createdAt))}
              </p>
            </div>
            <Link
              href={admin ? `/admin/reports/${report.id}` : `/reports/${report.id}`}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              {report.status === "DRAFT" && !admin
                ? t("Continue draft")
                : t("View report")}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </Card>
      ))}
    </div>
  );
}
