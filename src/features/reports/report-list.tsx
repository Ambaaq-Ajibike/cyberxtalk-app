"use client";

import Link from "next/link";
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
  const query = useReports(status);
  if (query.isLoading) return <LoadingState label="Loading reports…" />;
  if (query.isError) {
    return (
      <ErrorState
        message={query.error.message}
        onRetry={() => void query.refetch()}
      />
    );
  }
  if (!query.data?.items.length) {
    return (
      <EmptyState
        title={admin ? "No reports in this queue" : "You have no reports yet"}
        description={
          admin
            ? "Reports will appear here when they reach this review state."
            : "Start a report using text or voice and it will appear here."
        }
      />
    );
  }
  return <ReportItems reports={query.data.items} admin={admin} />;
}

export function ReportItems({
  reports,
  admin = false,
}: {
  reports: ReadonlyArray<ReportSummary>;
  admin?: boolean;
}) {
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
                    ? "Voice report"
                    : "Text report"}
                {" · "}
                {new Intl.DateTimeFormat("en-NG", {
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
                ? "Continue draft"
                : "View report"}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </Card>
      ))}
    </div>
  );
}
