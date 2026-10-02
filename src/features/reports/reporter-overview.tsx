"use client";
import { errorMessage } from "@/i18n/errors";
import { useTranslations, useFormatLocale } from "@/i18n/client";

import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CircleCheckBig,
  Files,
  PencilLine,
  TriangleAlert,
} from "lucide-react";
import { useReporterOverview } from "@/hooks/use-reports";
import { ErrorState, EmptyState } from "@/components/feedback/async-state";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { ReportItems } from "@/features/reports/report-list";
import { cn } from "@/lib/utils";

export function ReporterOverview() {
  const t = useTranslations();
  const formatLocale = useFormatLocale();
  const query = useReporterOverview();

  if (query.isLoading) return <OverviewSkeleton />;
  if (query.isError) {
    return (
      <ErrorState
        message={errorMessage(query.error, t)}
        onRetry={() => void query.refetch()}
      />
    );
  }
  if (!query.data) return null;

  const metrics = [
    { label: t("Total reports"), value: query.data.metrics.total, icon: Files, tone: "text-primary bg-primary/10" },
    { label: t("Saved drafts"), value: query.data.metrics.drafts, icon: PencilLine, tone: "text-secondary bg-secondary/10" },
    { label: t("Active reports"), value: query.data.metrics.active, icon: Activity, tone: "text-warning bg-warning/10" },
    { label: t("Failed reports"), value: query.data.metrics.failed, icon: TriangleAlert, tone: "text-danger bg-danger/10" },
    { label: t("Resolved"), value: query.data.metrics.resolved, icon: CircleCheckBig, tone: "text-success bg-success/10" },
  ] as const;

  return (
    <div className="space-y-8">
      <section aria-labelledby="report-metrics-heading">
        <h2 id="report-metrics-heading" className="sr-only">{t("Report overview")}</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {metrics.map(({ label, value, icon: Icon, tone }) => (
            <Card key={label} className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{label}</p>
                  <p className="mt-3 text-3xl font-semibold tracking-tight">{value.toLocaleString(formatLocale)}</p>
                </div>
                <span className={cn("grid size-10 place-items-center rounded-lg", tone)}>
                  <Icon className="size-5" aria-hidden="true" />
                </span>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="recent-reports-heading">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h2 id="recent-reports-heading" className="text-xl font-semibold">{t("Recent reports")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t("Your five most recently updated reports.")}</p>
          </div>
          {query.data.recentReports.length > 0 ? (
            <Link href="/reports" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "shrink-0")}>
              {t("View all")}{" "}<ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
        {query.data.recentReports.length > 0 ? (
          <ReportItems reports={query.data.recentReports} />
        ) : (
          <EmptyState title={t("You have no reports yet")} description={t("Start a report using text or voice and it will appear here.")} />
        )}
      </section>
    </div>
  );
}

function OverviewSkeleton() {
  const t = useTranslations();
  return (
    <div className="space-y-8" aria-label={t("Loading dashboard overview")}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => (
          <Card key={index} className="h-32 animate-pulse bg-muted/50" />
        ))}
      </div>
      <Card className="h-64 animate-pulse bg-muted/50" />
    </div>
  );
}
