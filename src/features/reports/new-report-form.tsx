"use client";
import { errorMessage } from "@/i18n/errors";
import { useTranslations, useFormatLocale } from "@/i18n/client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  AudioLines,
  Check,
  FileText,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { reportApi } from "@/services/report-api";
import { ApiClientError } from "@/services/api-client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DatePicker } from "@/components/ui/date-picker";
import { ImageEvidencePicker, type ImageEvidence } from "@/features/reports/image-evidence-picker";
import {
  VoiceRecorder,
  type VoiceRecording,
} from "@/features/reports/voice-recorder";
import { cn } from "@/lib/utils";
import type {
  ReportDetails,
  ReportSummary,
} from "@/application/ports/report-store";
import { reportKeys } from "@/hooks/use-reports";

export function NewReportForm({
  initialDraft,
  anonymous = false,
}: {
  initialDraft?: ReportDetails;
  anonymous?: boolean;
}) {
  const t = useTranslations();
  const formatLocale = useFormatLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [channel, setChannel] = useState<"TEXT" | "VOICE">(
    initialDraft?.narrativeChannel ?? "TEXT",
  );
  const [text, setText] = useState(initialDraft?.draftText ?? "");
  const [incidentDate, setIncidentDate] = useState(
    initialDraft?.incidentDate.date ??
      initialDraft?.incidentDate.occurredAtUtc?.slice(0, 10) ??
      "",
  );
  const [voice, setVoice] = useState<VoiceRecording | null>(() => {
    if (!initialDraft?.voiceRecording) return null;
    return {
      blob: null,
      evidenceId: initialDraft.voiceRecording.evidenceId,
      durationSeconds: initialDraft.voiceRecording.durationSeconds,
      url: `/api/v1/reports/${encodeURIComponent(initialDraft.id)}/evidence/${encodeURIComponent(initialDraft.voiceRecording.evidenceId)}/playback`,
    };
  });
  const [imageEvidence, setImageEvidence] = useState<ImageEvidence | null>(() => {
    const evidence = initialDraft?.supportingEvidence[0];
    if (!evidence) return null;
    return {
      file: null,
      evidenceId: evidence.evidenceId,
      url: `/api/v1/reports/${encodeURIComponent(initialDraft.id)}/evidence/${encodeURIComponent(evidence.evidenceId)}/playback`,
      name: evidence.originalName,
      sizeBytes: evidence.sizeBytes,
    };
  });
  const [privacy, setPrivacy] = useState(false);
  const [accuracy, setAccuracy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [removedEvidenceId, setRemovedEvidenceId] = useState<string | null>(
    null,
  );
  const [removedImageEvidenceId, setRemovedImageEvidenceId] = useState<string | null>(null);
  const [activeDraft, setActiveDraft] = useState<ReportSummary | null>(
    initialDraft ?? null,
  );
  const [submittedReference, setSubmittedReference] = useState<string | null>(null);

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    if (!privacy || !accuracy) {
      toast.error(t("Confirmation required"), {
        description:
          t("Accept the privacy and accuracy declarations to continue."),
      });
      return;
    }
    if (channel === "TEXT" && text.trim().length < 30) {
      toast.error(t("Report needs more detail"), {
        description: t("Provide at least 30 characters describing what happened."),
      });
      return;
    }
    if (
      channel === "VOICE" &&
      (!voice || voice.durationSeconds < 3 || voice.durationSeconds > 300)
    ) {
      toast.error(t("Recording length is not valid"), {
        description: t("Record a voice report between 3 seconds and 5 minutes."),
      });
      return;
    }

    setSubmitting(true);
    try {
      const updated = await persistDraft();
      const submitted = await reportApi.submit(updated.id, updated.version);
      toast.success(t("Report submitted securely"), {
        description: t("Reference {reference} is ready for processing.", { reference: submitted.reference }),
      });
      if (anonymous) {
        setSubmittedReference(submitted.reference);
        return;
      }
      await queryClient.invalidateQueries({
        queryKey: reportKeys.detail(submitted.id),
      });
      await queryClient.invalidateQueries({ queryKey: reportKeys.all });
      router.push(`/reports/${submitted.id}`);
      router.refresh();
    } catch (caught: unknown) {
      const message =
        caught instanceof ApiClientError
          ? errorMessage(caught, t)
          : caught instanceof Error
            ? errorMessage(caught, t)
            : t("The report could not be submitted.");
      toast.error(t("Report submission failed"), { description: message });
    } finally {
      setSubmitting(false);
    }
  }

  async function saveDraft(): Promise<void> {
    setSaving(true);
    try {
      const updated = await persistDraft();
      toast.success(t("Draft saved"), {
        description: t("{reference} can be continued at any time.", { reference: updated.reference }),
      });
      await queryClient.invalidateQueries({
        queryKey: reportKeys.detail(updated.id),
      });
      await queryClient.invalidateQueries({ queryKey: reportKeys.all });
      router.replace("/reports");
    } catch (caught: unknown) {
      const message =
        caught instanceof ApiClientError
          ? errorMessage(caught, t)
          : caught instanceof Error
            ? errorMessage(caught, t)
            : t("The draft could not be saved.");
      toast.error(t("Could not save draft"), { description: message });
    } finally {
      setSaving(false);
    }
  }

  async function persistDraft(): Promise<ReportSummary> {
    let draft = activeDraft;
    if (!draft) {
      draft = anonymous
        ? await reportApi.createAnonymous(channel)
        : await reportApi.create(channel);
      setActiveDraft(draft);
    }

    if (channel === "VOICE" && voice?.blob && !voice.evidenceId) {
      const uploaded = await reportApi.uploadVoice(
        draft.id,
        voice.blob,
        `voice-report-${draft.reference}.webm`,
        voice.durationSeconds,
      );
      setVoice({
        blob: voice.blob,
        evidenceId: uploaded.id,
        durationSeconds: uploaded.durationSeconds ?? voice.durationSeconds,
        url: voice.url,
      });
      setRemovedEvidenceId(null);
    } else if (removedEvidenceId) {
      await reportApi.deleteVoice(draft.id, removedEvidenceId);
      setRemovedEvidenceId(null);
    }

    if (removedImageEvidenceId) {
      await reportApi.deleteEvidence(draft.id, removedImageEvidenceId);
      setRemovedImageEvidenceId(null);
    }
    if (imageEvidence?.file && !imageEvidence.evidenceId) {
      const uploaded = await reportApi.uploadImage(draft.id, imageEvidence.file);
      setImageEvidence({ ...imageEvidence, evidenceId: uploaded.id });
    }

    const updated = await reportApi.updateDraft(draft.id, {
      narrativeChannel: channel,
      declaredLanguage: "auto",
      ...(channel === "TEXT" ? { text: text.trim() } : {}),
      expectedVersion: draft.version,
      ...(incidentDate
        ? {
            incidentDate: {
              precision: "DATE_ONLY" as const,
              date: incidentDate,
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
              utcOffsetMinutes: -new Date().getTimezoneOffset(),
            },
          }
        : {}),
    });
    setActiveDraft(updated);
    return updated;
  }

  async function deleteDraft(): Promise<void> {
    if (!activeDraft) return;
    setDeleting(true);
    try {
      await reportApi.deleteDraft(activeDraft.id, activeDraft.version);
      queryClient.removeQueries({
        queryKey: reportKeys.detail(activeDraft.id),
      });
      await queryClient.invalidateQueries({ queryKey: reportKeys.all });
      toast.success(t("Draft deleted"), {
        description: t("{reference} has been permanently removed.", { reference: activeDraft.reference }),
      });
      router.replace("/reports");
      router.refresh();
    } catch (caught: unknown) {
      const message =
        caught instanceof ApiClientError
          ? errorMessage(caught, t)
          : t("The draft could not be deleted.");
      toast.error(t("Could not delete draft"), { description: message });
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  if (submittedReference) {
    return (
      <div className="py-8 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-success/10 text-success"><Check className="size-7" aria-hidden="true" /></span>
        <h2 className="mt-5 text-2xl font-semibold">{t("Your anonymous report has been submitted")}</h2>
        <p className="mt-3 text-sm text-muted-foreground">{t("Keep this reference for your records.")}</p>
        <p className="mx-auto mt-4 w-fit rounded-lg border border-primary/30 bg-primary/10 px-5 py-3 font-mono text-lg font-semibold text-primary">{submittedReference}</p>
        <p className="mx-auto mt-5 max-w-lg text-sm leading-6 text-muted-foreground">{t("This anonymous report cannot be edited or privately tracked. It may appear in the public archive after closure.")}</p>
      </div>
    );
  }

  return (
    <form className="space-y-8" onSubmit={(event) => void submit(event)}>
      <p className="rounded-xl border border-warning/30 bg-warning/5 p-4 text-sm">{t("Archived reports are public, including their narratives and attachments. Do not include information you do not want made public.")}</p>
      <p className="text-sm text-muted-foreground">{t("Write or speak in English, Yoruba, Hausa, Igbo, or Nigerian Pidgin. Your original account is preserved alongside an English version for review. Mixed or uncertain language is flagged for human review.")}</p>
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">{t("How would you like to report?")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("Choose one primary way to explain the incident.")}{" "}</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <ChannelButton
            active={channel === "TEXT"}
            title={t("Type my report")}
            description={t("Write what happened in your own words.")}
            icon={FileText}
            onClick={() => setChannel("TEXT")}
          />
          <ChannelButton
            active={channel === "VOICE"}
            title={t("Record my report")}
            description={t("Speak for up to five minutes.")}
            icon={AudioLines}
            onClick={() => setChannel("VOICE")}
          />
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">{t("Tell us what happened")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("Include the affected account, device, platform, or system; when you noticed it; how you were affected; and whether it is still happening.")}{" "}</p>
        </div>
        <div className="rounded-xl border border-warning/25 bg-warning/5 p-4 text-sm text-muted-foreground">
          <div className="flex gap-3">
            <ShieldAlert className="size-5 shrink-0 text-warning" aria-hidden="true" />
            <p>
              {t("Do not include passwords, PINs, one-time passwords, recovery phrases, card security codes, or private keys.")}{" "}</p>
          </div>
        </div>
        {channel === "TEXT" ? (
          <div className="space-y-2">
            <Label htmlFor="narrative">{t("Incident description")}</Label>
            <Textarea
              id="narrative"
              value={text}
              onChange={(event) => setText(event.target.value)}
              minLength={30}
              maxLength={10_000}
              rows={10}
              placeholder={t("Describe what happened, when you noticed it, what was affected, and the impact…")}
            />
            <p className="text-right text-xs text-muted-foreground">
              {text.length.toLocaleString(formatLocale)} / 10,000
            </p>
          </div>
        ) : (
          <VoiceRecorder
            value={voice}
            onChange={(recording) => {
              if (!recording && voice?.evidenceId) {
                setRemovedEvidenceId(voice.evidenceId);
              }
              setVoice(recording);
            }}
          />
        )}
      </section>

      <section className="space-y-2">
        <Label htmlFor="incidentDate">
          {t("When did it happen or when did you discover it?")}{" "}
          <span className="font-normal text-muted-foreground">{t("(optional)")}</span>
        </Label>
        <DatePicker
          id="incidentDate"
          value={incidentDate}
          onChange={setIncidentDate}
          max={utcTodayAsLocalDate()}
          placeholder={t("Choose an incident date")}
        />
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold">{t("Supporting image")}{" "}<span className="font-normal text-muted-foreground">{t("(optional)")}</span></h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("Add one screenshot or photo that helps explain the incident. Remove passwords, codes, and private keys first.")}</p>
        </div>
        <ImageEvidencePicker
          value={imageEvidence}
          onChange={(next) => {
            if (imageEvidence?.evidenceId && imageEvidence.evidenceId !== next?.evidenceId) {
              setRemovedImageEvidenceId(imageEvidence.evidenceId);
            }
            setImageEvidence(next);
          }}
        />
      </section>

      <section className="space-y-4 rounded-xl border border-border bg-background p-5">
        <Checkbox
          checked={privacy}
          onChange={setPrivacy}
          label={t("I understand that CyberXTalk will securely process this information to review my incident.")}
        />
        <Checkbox
          checked={accuracy}
          onChange={setAccuracy}
          label={t("I confirm that this information is true and accurate to the best of my knowledge.")}
        />
      </section>

      <ConfirmDialog
        open={confirmDelete}
        title={t("Delete this draft?")}
        description={t("This permanently removes the draft and its uploaded recording. This action cannot be undone.")}
        confirmLabel={t("Delete permanently")}
        cancelLabel={t("Keep draft")}
        busy={deleting}
        onConfirm={() => void deleteDraft()}
        onOpenChange={setConfirmDelete}
      />

      <div className="flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:items-center">
        {initialDraft ? (
          <Button
            type="button"
            variant="ghost"
            className="text-danger hover:bg-danger/10"
            onClick={() => setConfirmDelete(true)}
            disabled={saving || submitting || deleting || confirmDelete}
          >
            <Trash2 className="size-4" aria-hidden="true" />
            {t("Delete draft")}{" "}</Button>
        ) : null}
        <div className="grid gap-3 sm:ml-auto sm:flex">
          {!anonymous ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => void saveDraft()}
              disabled={saving || submitting || deleting}
            >
              {saving ? t("Saving draft…") : t("Save draft")}
            </Button>
          ) : null}
          <Button type="submit" disabled={saving || submitting || deleting}>
            {submitting ? t("Submitting securely…") : t("Submit report")}
          </Button>
        </div>
      </div>
    </form>
  );
}

function utcTodayAsLocalDate(): Date {
  const now = new Date();
  return new Date(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 12);
}

function ChannelButton({
  active,
  title,
  description,
  icon: Icon,
  onClick,
}: {
  active: boolean;
  title: string;
  description: string;
  icon: typeof FileText;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "relative rounded-xl border bg-card p-5 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        active ? "border-primary ring-1 ring-primary" : "hover:border-primary/50",
      )}
    >
      {active ? (
        <span className="absolute right-3 top-3 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
          <Check className="size-3.5" aria-hidden="true" />
        </span>
      ) : null}
      <Icon className="size-6 text-primary" aria-hidden="true" />
      <span className="mt-4 block font-semibold">{title}</span>
      <span className="mt-1 block text-sm text-muted-foreground">
        {description}
      </span>
    </button>
  );
}

function Checkbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 size-4 rounded border-input accent-primary"
      />
      <span>{label}</span>
    </label>
  );
}
