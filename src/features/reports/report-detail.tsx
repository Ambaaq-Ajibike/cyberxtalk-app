  "use client";
  import { enumLabel } from "@/i18n/labels";
  import { errorMessage } from "@/i18n/errors";
  import { useTranslations, useFormatLocale } from "@/i18n/client";

  import { useState } from "react";
  import { languageLabels, type ReportingLanguage } from "@/domain/reporting/languages";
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
    const t = useTranslations();
    const formatLocale = useFormatLocale();
    const query = useReport(reportId);
    const queryClient = useQueryClient();
    const [reason, setReason] = useState("");
    const [selectedStatus, setSelectedStatus] = useState("");
    const [clarificationText, setClarificationText] = useState("");
    const [noteText, setNoteText] = useState("");
    const [actionError, setActionError] = useState<string | null>(null);
    const [archiveConfirmationOpen, setArchiveConfirmationOpen] = useState(false);
    const [retryConfirmationOpen, setRetryConfirmationOpen] = useState(false);
    const mutation = useMutation({
      mutationFn: async (status: string) => {
        if (!query.data) throw new Error(t("Report is unavailable."));
        return apiClient.post(`/api/v1/admin/reports/${reportId}/status`, {
          status,
          reason: reason || `Administrator changed status to ${status}.`,
          expectedVersion: query.data.version,
        });
      },
      onSuccess: () => {
        setReason("");
        setSelectedStatus("");
        setArchiveConfirmationOpen(false);
        toast.success(t("Report status updated"));
        void queryClient.invalidateQueries({ queryKey: reportKeys.all });
      },
      onError: (error: unknown) => {
        const message =
          error instanceof ApiClientError ? errorMessage(error, (key) => key) : "The action failed.";
        setActionError(message);
        toast.error(t("Status update failed"), { description: t(message) });
      },
    });
    const reviewMutation = useMutation({
      mutationFn: async () => {
        if (!query.data) throw new Error(t("Report is unavailable."));
        return reportApi.requestReview(reportId, query.data.version, reason);
      },
      onSuccess: () => {
        setReason("");
        toast.success(t("Human review requested"));
        void queryClient.invalidateQueries({ queryKey: reportKeys.all });
      },
      onError: (error: unknown) => {
        const message =
          error instanceof ApiClientError
            ? errorMessage(error, (key) => key)
            : "The review request failed.";
        setActionError(message);
        toast.error(t("Review request failed"), { description: t(message) });
      },
    });
    const retryMutation = useMutation({
      mutationFn: async () => {
        if (!query.data) throw new Error(t("Report is unavailable."));
        return apiClient.post(`/api/v1/admin/reports/${reportId}/status`, {
          status: "PROCESSING",
          reason: "Administrator confirmed a retry after automated processing failed.",
          expectedVersion: query.data.version,
        });
      },
      onSuccess: () => {
        setRetryConfirmationOpen(false);
        toast.success(t("Report processing restarted"));
        void queryClient.invalidateQueries({ queryKey: reportKeys.all });
      },
      onError: (error: unknown) => {
        const message = error instanceof ApiClientError
          ? errorMessage(error, (key) => key)
          : "Processing could not be restarted.";
        toast.error(t("Retry failed"), { description: t(message) });
      },
    });
    const clarificationMutation = useMutation({
      mutationFn: async (clarificationId?: string) => {
        if (!query.data) throw new Error(t("Report is unavailable."));
        if (admin) {
          return apiClient.post(`/api/v1/admin/reports/${reportId}/clarifications`, {
            question: clarificationText,
            expectedVersion: query.data.version,
          });
        }
        if (!clarificationId) throw new Error(t("Clarification is unavailable."));
        return apiClient.post(`/api/v1/clarifications/${clarificationId}/responses`, {
          response: clarificationText,
        });
      },
      onSuccess: () => {
        setClarificationText("");
        toast.success(admin ? t("Clarification requested") : t("Response sent"));
        void queryClient.invalidateQueries({ queryKey: reportKeys.all });
      },
      onError: (error: unknown) => {
        const message =
          error instanceof ApiClientError ? errorMessage(error, (key) => key) : "The response failed.";
        setActionError(message);
        toast.error(t("Action failed"), { description: t(message) });
      },
    });
    const noteMutation = useMutation({
      mutationFn: () =>
        apiClient.post(`/api/v1/admin/reports/${reportId}/notes`, {
          content: noteText,
        }),
      onSuccess: () => {
        setNoteText("");
        toast.success(t("Internal note saved"));
        void queryClient.invalidateQueries({ queryKey: reportKeys.all });
      },
      onError: (error: unknown) => {
        const message =
          error instanceof ApiClientError ? errorMessage(error, (key) => key) : "The note could not be saved.";
        setActionError(message);
        toast.error(t("Could not save note"), { description: t(message) });
      },
    });

    if (query.isLoading) return <LoadingState label={t("Loading report…")} />;
    if (query.isError) {
      return <ErrorState message={errorMessage(query.error, t)} onRetry={() => void query.refetch()} />;
    }
    const report = query.data;
    if (!report) return null;
    if (!admin && report.status === "DRAFT") {
      return (
        <div className="mx-auto max-w-3xl">
          <div className="mb-6">
            <p className="text-sm font-semibold text-primary">
              {t("Draft")}{" "}{report.reference}
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">
              {t("Continue your incident report")}{" "}</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {t("Review what you previously entered, make any changes, and submit when you are ready.")}{" "}</p>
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
              {t("Submitted")}{" "}
              {report.submittedAt
                ? new Intl.DateTimeFormat(formatLocale, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  }).format(new Date(report.submittedAt))
                : t("not yet")}
            </p>
          </div>
          {admin && report.status === "PROCESSING_FAILED" ? (
            <Button onClick={() => setRetryConfirmationOpen(true)} disabled={retryMutation.isPending}>
              <RotateCcw className="size-4" aria-hidden="true" />
              {t("Retry processing")}{" "}</Button>
          ) : null}
        </section>

        {report.status === "ARCHIVED" ? <Card className="p-5">
          <p className="font-semibold">{t("Archived report")}</p>
          <p className="mt-2 text-sm text-muted-foreground">{t("Archived")}{" "}{report.archivedAt ? formatDateTime(report.archivedAt, formatLocale) : ""}{t(". Original evidence and history are preserved. An administrator must restore this report before changing it.")}</p>
        </Card> : null}
        {admin && (report.status === "CLOSED" || report.status === "ARCHIVED") ? <Card className="space-y-3 p-5">
          <Label htmlFor="archive-reason">{report.status === "ARCHIVED" ? t("Reason for restoration") : t("Reason for archiving")}</Label>
          <Textarea id="archive-reason" value={reason} onChange={(event) => setReason(event.target.value)} />
          {actionError ? <p role="alert" className="text-sm text-danger">{t(actionError)}</p> : null}
          <Button disabled={reason.trim().length < 5 || mutation.isPending} onClick={() => setArchiveConfirmationOpen(true)}>
            {report.status === "ARCHIVED" ? t("Restore to closed") : t("Archive report")}
          </Button>
        </Card> : null}
        <ConfirmDialog open={archiveConfirmationOpen} onOpenChange={setArchiveConfirmationOpen}
          title={report.status === "ARCHIVED" ? t("Restore this report?") : t("Archive this report?")}
          description={report.status === "ARCHIVED" ? t("Restoring removes this report and its attachments from public access. Copies already downloaded cannot be recalled.") : t("Archiving publishes this report's contents and attachments for everyone to view. Account details and internal notes remain private.")}
          confirmLabel={report.status === "ARCHIVED" ? t("Restore report") : t("Archive report")}
          busyLabel={t("Saving…")} intent="primary" busy={mutation.isPending}
          onConfirm={() => mutation.mutate(report.status === "ARCHIVED" ? "CLOSED" : "ARCHIVED")} />
        <ConfirmDialog
          open={retryConfirmationOpen}
          title={t("Retry report processing?")}
          description={t("This will start a new automated processing run. The report and its existing processing history will be preserved.")}
          confirmLabel={t("Retry processing")}
          busyLabel={t("Restarting processing…")}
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
                {t("This report does not appear to be cybersecurity-related")}{" "}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-6 text-muted-foreground">
                {report.relevance.reporterExplanation}
              </p>
              {!admin ? (
                <div className="mt-5 space-y-3">
                  <Label htmlFor="reviewReason">
                    {t("Explain why you believe this should be reviewed")}{" "}</Label>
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
                    {t("Request human review")}{" "}</Button>
                </div>
              ) : null}
            </CardContent>
          </Card>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
          <div className="space-y-6">
            <DetailCard icon={FileText} title={t("Original report")}>
              {report.narrativeChannel === "VOICE" && report.voiceRecording ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground"><Mic className="size-4 text-primary" />{t("Voice narrative ·")}{" "}{formatDuration(report.voiceRecording.durationSeconds)}</div>
                  <audio className="w-full" controls preload="none" src={`/api/v1/reports/${encodeURIComponent(report.id)}/evidence/${encodeURIComponent(report.voiceRecording.evidenceId)}/playback`}>{t("Your browser does not support audio playback.")}</audio>
                </div>
              ) : (
                <p className="whitespace-pre-wrap text-sm leading-7">{report.latestSubmittedText ?? report.draftText ?? t("No narrative is available.")}</p>
              )}
            </DetailCard>
            <DetailCard icon={CalendarDays} title={t("Incident timing")}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Metric label={t("Reported or discovered")} value={formatIncidentDate(report, formatLocale, t)} />
                <Metric label={t("Submitted")} value={report.submittedAt ? formatDateTime(report.submittedAt, formatLocale) : t("Not submitted")} />
              </div>
              {report.incidentDate.timezone ? <p className="mt-3 text-xs text-muted-foreground">{t("Reporter timezone:")}{" "}{report.incidentDate.timezone} {" "}{t("· Precision:")}{" "}{enumLabel(report.incidentDate.precision, t)}</p> : null}
            </DetailCard>
            {report.supportingEvidence.length > 0 ? (
              <DetailCard icon={Paperclip} title={t("Supporting evidence")}>
                <div className="grid gap-4 sm:grid-cols-2">
                  {report.supportingEvidence.map((evidence) => (
                    <a key={evidence.evidenceId} href={`/api/v1/reports/${encodeURIComponent(report.id)}/evidence/${encodeURIComponent(evidence.evidenceId)}/playback`} target="_blank" rel="noreferrer" className="overflow-hidden rounded-xl border border-border bg-background transition hover:border-primary/60">
                      <Image src={`/api/v1/reports/${encodeURIComponent(report.id)}/evidence/${encodeURIComponent(evidence.evidenceId)}/playback`} alt={t("Supporting evidence: {name}", { name: evidence.originalName })} width={560} height={320} unoptimized className="h-44 w-full object-cover" />
                      <div className="p-3"><p className="truncate text-sm font-semibold">{evidence.originalName}</p><p className="mt-1 text-xs text-muted-foreground">{formatBytes(evidence.sizeBytes)} · {evidence.mimeType}</p></div>
                    </a>
                  ))}
                </div>
              </DetailCard>
            ) : null}
            {admin && report.status === "ARCHIVED" && report.internalNotes?.length ? (
              <DetailCard icon={FileText} title={t("Internal notes")}>
                {report.internalNotes.map((note) => <div key={note.id} className="mb-3"><p>{note.content}</p><p className="text-xs text-muted-foreground">{note.authorName}</p></div>)}
              </DetailCard>
            ) : null}
            {report.classification ? (
              <DetailCard icon={Bot} title={t("Processing summary")}>
                <p className="text-sm leading-7">{report.classification.summary}</p>
                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <Metric label={t("Category")} value={enumLabel(report.classification.category, t)} />
                  <Metric label={t("Severity")} value={enumLabel(report.classification.severity, t)} />
                  <Metric label={t("Urgency")} value={enumLabel(report.classification.urgency, t)} />
                </div>
              </DetailCard>
            ) : null}
            {report.languageProcessing ? (
              <DetailCard icon={Languages} title={t("Language processing")}>
                <p className="text-sm">{t("Detected language:")}{" "}{t(languageLabels[report.languageProcessing.detectedLanguage as ReportingLanguage] ?? report.languageProcessing.detectedLanguage)} {" "}{t("· Selected language:")}{" "}{t(languageLabels[report.declaredLanguage as ReportingLanguage] ?? report.declaredLanguage)}</p>
                <p className="mt-2 text-sm text-muted-foreground">{t("Machine-generated interpretation. Compare it with the original account before making a decision.")}</p>
                {report.languageProcessing.reviewRequired ? <p role="status" className="mt-3 text-sm text-warning">{t("Human language review required:")}{" "}{report.languageProcessing.reviewReason}</p> : null}
                <p className="mt-4 font-semibold">{t("Prepared English narrative")}</p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-7" lang="en">{report.languageProcessing.normalizedText}</p>
              </DetailCard>
            ) : null}
            {report.transcript ? (
              <DetailCard icon={Languages} title={t("Voice transcript")}>
                <p className="whitespace-pre-wrap text-sm leading-7">
                  {report.transcript}
                </p>
              </DetailCard>
            ) : null}
            {report.translation ? (
              <DetailCard icon={Languages} title={t("English translation")}>
                <p className="whitespace-pre-wrap text-sm leading-7">
                  {report.translation}
                </p>
              </DetailCard>
            ) : null}
            {report.clarifications.length > 0 ? (
              <DetailCard icon={FileText} title={t("Additional information")}>
                <div className="space-y-5">
                  {report.clarifications.map((item) => (
                    <div key={item.id} className="rounded-lg border border-border p-4">
                      <p className="text-sm font-semibold">{item.question}</p>
                      {item.response ? (
                        <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">
                          {item.response}
                        </p>
                      ) : !admin && report.status !== "ARCHIVED" ? (
                        <div className="mt-4 space-y-3">
                          <Label htmlFor={`clarification-${item.id}`}>{t("Your response")}</Label>
                          <Textarea
                            id={`clarification-${item.id}`}
                            value={clarificationText}
                            onChange={(event) => setClarificationText(event.target.value)}
                          />
                          <Button
                            onClick={() => clarificationMutation.mutate(item.id)}
                            disabled={clarificationText.trim().length < 10 || clarificationMutation.isPending}
                          >
                            {t("Send response")}{" "}</Button>
                        </div>
                      ) : (
                        <p className="mt-2 text-sm text-warning">{t("Awaiting reporter response")}</p>
                      )}
                    </div>
                  ))}
                </div>
              </DetailCard>
            ) : null}
            {admin && report.status !== "ARCHIVED" && report.status !== "PROCESSING" && report.status !== "SUBMITTED" ? (
              <div className="grid gap-6 xl:grid-cols-2">
                <Card>
                  <CardHeader><CardTitle className="text-base">{t("Administrator actions")}</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    {actionError ? <p role="alert" className="text-sm text-danger">{t(actionError)}</p> : null}
                    <div className="space-y-2">
                      <Label htmlFor="adminStatus">{t("New status")}</Label>
                      <select
                        id="adminStatus"
                        value={selectedStatus}
                        onChange={(event) => setSelectedStatus(event.target.value)}
                        className="h-11 w-full rounded-md border border-input bg-card px-3 text-sm shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        <option value="">{t("Select a status")}</option>
                        {administratorStatuses.filter((status) => status !== report.status).map((status) => (
                          <option key={status} value={status}>{enumLabel(status, t)}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="adminReason">{t("Decision reason")}</Label>
                      <Textarea id="adminReason" value={reason} onChange={(event) => setReason(event.target.value)} placeholder={t("Record the reason for this decision…")} />
                    </div>
                    <Button
                      variant={selectedStatus === "OUT_OF_SCOPE" ? "danger" : "default"}
                      onClick={() => mutation.mutate(selectedStatus)}
                      disabled={!selectedStatus || reason.trim().length < 5 || mutation.isPending}
                    >
                      {t("Update status")}{" "}</Button>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle className="text-base">{t("Internal notes")}</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    {report.internalNotes?.map((note) => (
                      <div key={note.id} className="rounded-lg bg-muted p-3">
                        <p className="text-sm">{note.content}</p>
                        <p className="mt-2 text-xs text-muted-foreground">{note.authorName}</p>
                      </div>
                    ))}
                    <Label htmlFor="internalNote">{t("Add a private note")}</Label>
                    <Textarea id="internalNote" value={noteText} onChange={(event) => setNoteText(event.target.value)} />
                    <Button variant="outline" onClick={() => noteMutation.mutate()} disabled={noteText.trim().length < 2 || noteMutation.isPending}>{t("Save note")}</Button>
                  </CardContent>
                </Card>
              </div>
            ) : null}
          </div>

          <aside className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("Status history")}</CardTitle>
              </CardHeader>
              <CardContent>
                <ol className="space-y-4">
                  {report.statusHistory.map((item) => (
                    <li key={item.id} className="relative border-l border-border pl-4">
                      <span className="absolute -left-1.5 top-1 size-3 rounded-full border-2 border-card bg-primary" />
                      <p className="text-sm font-semibold">{enumLabel(item.newStatus, t)}</p>
                      {item.actorRole === "ADMINISTRATOR" ? (
                        <p className="mt-1 text-xs font-medium text-primary">{t("Manually changed by an administrator")}</p>
                      ) : null}
                      <p className="mt-1 text-xs text-muted-foreground">{item.reason}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {new Intl.DateTimeFormat(formatLocale, {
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
                <CardHeader><CardTitle className="text-base">{t("Request information")}</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <Label htmlFor="clarificationQuestion">{t("Question for the reporter")}</Label>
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
                    {t("Request clarification")}{" "}</Button>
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

  function formatIncidentDate(report: { incidentDate: ReportDetails["incidentDate"] }, formatLocale: string, t: (key: string) => string): string {
    if (report.incidentDate.date) return new Intl.DateTimeFormat(formatLocale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${report.incidentDate.date}T00:00:00Z`));
    if (report.incidentDate.occurredAtUtc) return formatDateTime(report.incidentDate.occurredAtUtc, formatLocale);
    return t("Not provided");
  }

  function formatDateTime(value: string, formatLocale: string): string { return new Intl.DateTimeFormat(formatLocale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)); }
  function formatDuration(seconds: number): string { return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`; }
  function formatBytes(value: number): string { return value >= 1024 * 1024 ? `${(value / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(value / 1024)} KB`; }

  const administratorStatuses = [
    "ACCEPTED",
    "OUT_OF_SCOPE",
    "IN_PROGRESS",
    "RESOLVED",
    "CLOSED",
  ] as const;
