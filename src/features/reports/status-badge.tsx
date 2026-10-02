"use client";
import { useTranslations } from "@/i18n/client";
import { Badge } from "@/components/ui/badge";
import type { ReportStatus } from "@/domain/reporting/report-types";

const labels: Record<ReportStatus, string> = {
  DRAFT: "Draft",
  SUBMITTED: "Submitted",
  PROCESSING: "Processing",
  PENDING_ADMIN_REVIEW: "Pending review",
  OUT_OF_SCOPE: "Out of scope",
  ADMIN_REVIEW_REQUESTED: "Review requested",
  ACCEPTED: "Accepted",
  IN_PROGRESS: "In progress",
  NEEDS_INFORMATION: "Needs information",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
  ARCHIVED: "Archived",
  PROCESSING_FAILED: "Processing failed",
  CANCELLED: "Cancelled",
};

export function StatusBadge({ status }: { status: ReportStatus }) {
  const t = useTranslations();
  const variant =
    status === "RESOLVED" || status === "CLOSED"
      ? "success"
      : status === "OUT_OF_SCOPE" || status === "PROCESSING_FAILED"
        ? "danger"
        : status === "PROCESSING" ||
            status === "NEEDS_INFORMATION" ||
            status === "PENDING_ADMIN_REVIEW"
          ? "warning"
          : "default";
  return <Badge variant={variant}>{t(labels[status])}</Badge>;
}
