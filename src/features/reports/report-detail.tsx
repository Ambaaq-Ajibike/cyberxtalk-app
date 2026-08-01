"use client";

import { useState } from "react";
import Image from "next/image";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Bot, CalendarDays, FileText, Languages, Mic, Paperclip, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { useReport, reportKeys } from "@/hooks/use-reports";
import { apiClient, ApiClientError } from "@/services/api-client";
import { reportApi } from "@/services/report-api";
import { LoadingState, ErrorState } from "@/components/feedback/async-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/features/reports/status-badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { NewReportForm } from "@/features/reports/new-report-form";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { ReportDetails } from "@/application/ports/report-store";

export function ReportDetail({
  reportId,
  admin = false,
}: {
  reportId: string;
  admin?: boolean;
}) {
  const query = useReport(reportId);
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [clarificationText, setClarificationText] = useState("");
  const [noteText, setNoteText] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [retryConfirmationOpen, setRetryConfirmationOpen] = useState(false);
  const mutation = useMutation({
    mutationFn: async (status: string) => {
      if (!query.data) throw new Error("Report is unavailable.");
      return apiClient.post(`/api/v1/admin/reports/${reportId}/status`, {
        status,
        reason: reason || `Administrator changed status to ${status}.`,
        expectedVersion: query.data.version,
      });
    },
    onSuccess: () => {
      setReason("");
      setSelectedStatus("");
      toast.success("Report status updated");
      void queryClient.invalidateQueries({ queryKey: reportKeys.all });
    },
    onError: (error: unknown) => {
      const message =
        error instanceof ApiClientError ? error.message : "The action failed.";
      setActionError(message);
      toast.error("Status update failed", { description: message });
    },
  });
  const reviewMutation = useMutation({
    mutationFn: async () => {
      if (!query.data) throw new Error("Report is unavailable.");
      return reportApi.requestReview(reportId, query.data.version, reason);
    },
    onSuccess: () => {
      setReason("");
      toast.success("Human review requested");
      void queryClient.invalidateQueries({ queryKey: reportKeys.all });
    },
    onError: (error: unknown) => {
      const message =
        error instanceof ApiClientError
          ? error.message
          : "The review request failed.";
      setActionError(message);
      toast.error("Review request failed", { description: message });
    },
  });
  const retryMutation = useMutation({
    mutationFn: async () => {
      if (!query.data) throw new Error("Report is unavailable.");
      return apiClient.post(`/api/v1/admin/reports/${reportId}/status`, {
        status: "PROCESSING",
        reason: "Administrator confirmed a retry after automated processing failed.",
        expectedVersion: query.data.version,
      });
    },
    onSuccess: () => {
      setRetryConfirmationOpen(false);
      toast.success("Report processing restarted");
      void queryClient.invalidateQueries({ queryKey: reportKeys.all });
    },
    onError: (error: unknown) => {
      const message = error instanceof ApiClientError
        ? error.message
        : "Processing could not be restarted.";
      toast.error("Retry failed", { description: message });
    },
  });
  const clarificationMutation = useMutation({
    mutationFn: async (clarificationId?: string) => {
      if (!query.data) throw new Error("Report is unavailable.");
      if (admin) {
        return apiClient.post(`/api/v1/admin/reports/${reportId}/clarifications`, {
          question: clarificationText,
          expectedVersion: query.data.version,
        });
      }
      if (!clarificationId) throw new Error("Clarification is unavailable.");
      return apiClient.post(`/api/v1/clarifications/${clarificationId}/responses`, {
        response: clarificationText,
      });
    },
    onSuccess: () => {
      setClarificationText("");
      toast.success(admin ? "Clarification requested" : "Response sent");
      void queryClient.invalidateQueries({ queryKey: reportKeys.all });
    },
    onError: (error: unknown) => {
      const message =
        error instanceof ApiClientError ? error.message : "The response failed.";
      setActionError(message);
      toast.error("Action failed", { description: message });
    },
  });
  const noteMutation = useMutation({
    mutationFn: () =>
      apiClient.post(`/api/v1/admin/reports/${reportId}/notes`, {
        content: noteText,
      }),
    onSuccess: () => {
      setNoteText("");
      toast.success("Internal note saved");
      void queryClient.invalidateQueries({ queryKey: reportKeys.all });
    },
    onError: (error: unknown) => {
      const message =
        error instanceof ApiClientError ? error.message : "The note could not be saved.";
      setActionError(message);
      toast.error("Could not save note", { description: message });
    },
  });

  if (query.isLoading) return <LoadingState label="Loading report…" />;
  if (query.isError) {
    return <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />;
  }
  const report = query.data;
  if (!report) return null;
  if (!admin && report.status === "DRAFT") {
    return (
      <div className="mx-auto max-w-3xl">
        <div className="mb-6">
          <p className="text-sm font-semibold text-primary">
            Draft {report.reference}
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">
            Continue your incident report
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Review what you previously entered, make any changes, and submit
            when you are ready.
          </p>
        </div>
        <Card className="p-5 sm:p-7">
          <NewReportForm
            key={`${report.id}:${report.version}:${report.voiceRecording?.evidenceId ?? "no-voice"}`}
            initialDraft={report}
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold tracking-tight">
              {report.reference}
            </h1>
            <StatusBadge status={report.status} />
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Submitted{" "}
            {report.submittedAt
              ? new Intl.DateTimeFormat("en-NG", {
                  dateStyle: "medium",
                  timeStyle: "short",
                }).format(new Date(report.submittedAt))
              : "not yet"}
          </p>
        </div>
        {admin && report.status === "PROCESSING_FAILED" ? (
          <Button onClick={() => setRetryConfirmationOpen(true)} disabled={retryMutation.isPending}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Retry processing
          </Button>
        ) : null}
      </section>

      <ConfirmDialog
        open={retryConfirmationOpen}
        title="Retry report processing?"
        description="This will start a new automated processing run. The report and its existing processing history will be preserved."
        confirmLabel="Retry processing"
        busyLabel="Restarting processing…"
        intent="primary"
        busy={retryMutation.isPending}
        onConfirm={() => retryMutation.mutate()}
        onOpenChange={setRetryConfirmationOpen}
      />

      {report.status === "OUT_OF_SCOPE" && report.relevance ? (
        <Card className="border-warning/35 bg-warning/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-warning" aria-hidden="true" />
              This report does not appear to be cybersecurity-related
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-6 text-muted-foreground">
              {report.relevance.reporterExplanation}
            </p>
            {!admin ? (
              <div className="mt-5 space-y-3">
                <Label htmlFor="reviewReason">
                  Explain why you believe this should be reviewed
                </Label>
                <Textarea
                  id="reviewReason"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  minLength={20}
                />
                <Button
                  onClick={() => reviewMutation.mutate()}
                  disabled={reason.trim().length < 20 || reviewMutation.isPending}
                >
                  Request human review
                </Button>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="space-y-6">
          <DetailCard icon={FileText} title="Original report">
            {report.narrativeChannel === "VOICE" && report.voiceRecording ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-muted-foreground"><Mic className="size-4 text-primary" />Voice narrative · {formatDuration(report.voiceRecording.durationSeconds)}</div>
                <audio className="w-full" controls preload="none" src={`/api/v1/reports/${encodeURIComponent(report.id)}/evidence/${encodeURIComponent(report.voiceRecording.evidenceId)}/playback`}>Your browser does not support audio playback.</audio>
              </div>
            ) : (
              <p className="whitespace-pre-wrap text-sm leading-7">{report.latestSubmittedText ?? report.draftText ?? "No narrative is available."}</p>
            )}
          </DetailCard>
          <DetailCard icon={CalendarDays} title="Incident timing">
            <div className="grid gap-4 sm:grid-cols-2">
              <Metric label="Reported or discovered" value={formatIncidentDate(report)} />
              <Metric label="Submitted" value={report.submittedAt ? formatDateTime(report.submittedAt) : "Not submitted"} />
            </div>
            {report.incidentDate.timezone ? <p className="mt-3 text-xs text-muted-foreground">Reporter timezone: {report.incidentDate.timezone} · Precision: {humanize(report.incidentDate.precision)}</p> : null}
          </DetailCard>
          {admin ? (
            <div className="grid gap-6 xl:grid-cols-2">
              <Card>
                  <CardHeader><CardTitle className="text-base">Administrator actions</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    {actionError ? <p role="alert" className="text-sm text-danger">{actionError}</p> : null}
                    <div className="space-y-2">
                      <Label htmlFor="adminStatus">New status</Label>
                      <select
                        id="adminStatus"
                        value={selectedStatus}
                        onChange={(event) => setSelectedStatus(event.target.value)}
                        className="h-11 w-full rounded-md border border-input bg-card px-3 text-sm shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        <option value="">Select a status</option>
                        {administratorStatuses.filter((status) => status !== report.status).map((status) => (
                          <option key={status} value={status}>{humanize(status)}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="adminReason">Decision reason</Label>
                      <Textarea id="adminReason" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Record the reason for this decision…" />
                    </div>
                    <Button
                      variant={selectedStatus === "OUT_OF_SCOPE" ? "danger" : "default"}
                      onClick={() => mutation.mutate(selectedStatus)}
                      disabled={!selectedStatus || reason.trim().length < 5 || mutation.isPending}
                    >
                      Update status
                    </Button>
                  </CardContent>
                </Card>
              <Card>
                <CardHeader><CardTitle className="text-base">Internal notes</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  {report.internalNotes?.map((note) => (
                    <div key={note.id} className="rounded-lg bg-muted p-3">
                      <p className="text-sm">{note.content}</p>
                      <p className="mt-2 text-xs text-muted-foreground">{note.authorName}</p>
                    </div>
                  ))}
                  <Label htmlFor="internalNote">Add a private note</Label>
                  <Textarea id="internalNote" value={noteText} onChange={(event) => setNoteText(event.target.value)} />
                  <Button variant="outline" onClick={() => noteMutation.mutate()} disabled={noteText.trim().length < 2 || noteMutation.isPending}>Save note</Button>
                </CardContent>
              </Card>
            </div>
          ) : null}
          {report.supportingEvidence.length > 0 ? (
            <DetailCard icon={Paperclip} title="Supporting evidence">
              <div className="grid gap-4 sm:grid-cols-2">
                {report.supportingEvidence.map((evidence) => (
                  <a key={evidence.evidenceId} href={`/api/v1/reports/${encodeURIComponent(report.id)}/evidence/${encodeURIComponent(evidence.evidenceId)}/playback`} target="_blank" rel="noreferrer" className="overflow-hidden rounded-xl border border-border bg-background transition hover:border-primary/60">
                    <Image src={`/api/v1/reports/${encodeURIComponent(report.id)}/evidence/${encodeURIComponent(evidence.evidenceId)}/playback`} alt={`Supporting evidence: ${evidence.originalName}`} width={560} height={320} unoptimized className="h-44 w-full object-cover" />
                    <div className="p-3"><p className="truncate text-sm font-semibold">{evidence.originalName}</p><p className="mt-1 text-xs text-muted-foreground">{formatBytes(evidence.sizeBytes)} · {evidence.mimeType}</p></div>
                  </a>
                ))}
              </div>
            </DetailCard>
          ) : null}
          {report.transcript ? (
            <DetailCard icon={Languages} title="Voice transcript">
              <p className="whitespace-pre-wrap text-sm leading-7">
                {report.transcript}
              </p>
            </DetailCard>
          ) : null}
          {report.translation ? (
            <DetailCard icon={Languages} title="English translation">
              <p className="whitespace-pre-wrap text-sm leading-7">
                {report.translation}
              </p>
            </DetailCard>
          ) : null}
          {report.classification ? (
            <DetailCard icon={Bot} title="Processing summary">
              <p className="text-sm leading-7">{report.classification.summary}</p>
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <Metric label="Category" value={humanize(report.classification.category)} />
                <Metric label="Severity" value={humanize(report.classification.severity)} />
                <Metric label="Urgency" value={humanize(report.classification.urgency)} />
              </div>
            </DetailCard>
          ) : null}
          {report.clarifications.length > 0 ? (
            <DetailCard icon={FileText} title="Additional information">
              <div className="space-y-5">
                {report.clarifications.map((item) => (
                  <div key={item.id} className="rounded-lg border border-border p-4">
                    <p className="text-sm font-semibold">{item.question}</p>
                    {item.response ? (
                      <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">
                        {item.response}
                      </p>
                    ) : !admin ? (
                      <div className="mt-4 space-y-3">
                        <Label htmlFor={`clarification-${item.id}`}>Your response</Label>
                        <Textarea
                          id={`clarification-${item.id}`}
                          value={clarificationText}
                          onChange={(event) => setClarificationText(event.target.value)}
                        />
                        <Button
                          onClick={() => clarificationMutation.mutate(item.id)}
                          disabled={clarificationText.trim().length < 10 || clarificationMutation.isPending}
                        >
                          Send response
                        </Button>
                      </div>
                    ) : (
                      <p className="mt-2 text-sm text-warning">Awaiting reporter response</p>
                    )}
                  </div>
                ))}
              </div>
            </DetailCard>
          ) : null}
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Status history</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-4">
                {report.statusHistory.map((item) => (
                  <li key={item.id} className="relative border-l border-border pl-4">
                    <span className="absolute -left-1.5 top-1 size-3 rounded-full border-2 border-card bg-primary" />
                    <p className="text-sm font-semibold">{humanize(item.newStatus)}</p>
                    {item.actorRole === "ADMINISTRATOR" ? (
                      <p className="mt-1 text-xs font-medium text-primary">Manually changed by an administrator</p>
                    ) : null}
                    <p className="mt-1 text-xs text-muted-foreground">{item.reason}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {new Intl.DateTimeFormat("en-NG", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(new Date(item.createdAt))}
                    </p>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>

          {admin && report.status === "IN_PROGRESS" ? (
            <Card>
              <CardHeader><CardTitle className="text-base">Request information</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <Label htmlFor="clarificationQuestion">Question for the reporter</Label>
                <Textarea
                  id="clarificationQuestion"
                  value={clarificationText}
                  onChange={(event) => setClarificationText(event.target.value)}
                />
                <Button
                  variant="outline"
                  onClick={() => clarificationMutation.mutate(undefined)}
                  disabled={clarificationText.trim().length < 10 || clarificationMutation.isPending}
                >
                  Request clarification
                </Button>
              </CardContent>
            </Card>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

function DetailCard({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof CalendarDays;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon className="size-5 text-primary" aria-hidden="true" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-muted p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-semibold">{value}</p>
    </div>
  );
}

function humanize(value: string): string {
  return value
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatIncidentDate(report: { incidentDate: ReportDetails["incidentDate"] }): string {
  if (report.incidentDate.date) return new Intl.DateTimeFormat("en-NG", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${report.incidentDate.date}T00:00:00Z`));
  if (report.incidentDate.occurredAtUtc) return formatDateTime(report.incidentDate.occurredAtUtc);
  return "Not provided";
}

function formatDateTime(value: string): string { return new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)); }
function formatDuration(seconds: number): string { return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`; }
function formatBytes(value: number): string { return value >= 1024 * 1024 ? `${(value / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(value / 1024)} KB`; }

const administratorStatuses = [
  "ACCEPTED",
  "OUT_OF_SCOPE",
  "IN_PROGRESS",
  "RESOLVED",
  "CLOSED",
] as const;
