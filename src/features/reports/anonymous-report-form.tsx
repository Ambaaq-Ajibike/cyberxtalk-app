"use client";

import { useState } from "react";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ApiClientError, apiClient } from "@/services/api-client";

export function AnonymousReportForm() {
  const [text, setText] = useState("");
  const [incidentDate, setIncidentDate] = useState("");
  const [privacy, setPrivacy] = useState(false);
  const [accuracy, setAccuracy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reference, setReference] = useState<string | null>(null);

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    if (text.trim().length < 30) {
      toast.error("Report needs more detail", { description: "Provide at least 30 characters describing what happened." });
      return;
    }
    if (!privacy || !accuracy) {
      toast.error("Confirmation required", { description: "Accept both declarations before submitting." });
      return;
    }
    setSubmitting(true);
    try {
      const result = await apiClient.post<{ reference: string }>("/api/v1/public/reports", {
        text: text.trim(),
        privacyAccepted: true,
        accuracyAccepted: true,
        ...(incidentDate ? {
          incidentDate: {
            precision: "DATE_ONLY",
            date: incidentDate,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            utcOffsetMinutes: -new Date().getTimezoneOffset(),
          },
        } : {}),
      });
      setReference(result.reference);
      toast.success("Anonymous report submitted securely");
    } catch (error: unknown) {
      const message = error instanceof ApiClientError ? error.message : "The report could not be submitted.";
      toast.error("Submission failed", { description: message });
    } finally {
      setSubmitting(false);
    }
  }

  if (reference) {
    return (
      <div className="py-8 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-success/10 text-success">
          <CheckCircle2 className="size-7" aria-hidden="true" />
        </span>
        <h2 className="mt-5 text-2xl font-semibold">Your report has been submitted</h2>
        <p className="mt-3 text-sm text-muted-foreground">Keep this reference for your records.</p>
        <p className="mx-auto mt-4 w-fit rounded-lg border border-primary/30 bg-primary/10 px-5 py-3 font-mono text-lg font-semibold text-primary">{reference}</p>
        <p className="mx-auto mt-5 max-w-lg text-sm leading-6 text-muted-foreground">
          Because this report was submitted anonymously, it cannot be viewed, edited, or tracked from an account.
        </p>
      </div>
    );
  }

  return (
    <form className="space-y-7" onSubmit={(event) => void submit(event)}>
      <div className="rounded-xl border border-warning/25 bg-warning/5 p-4 text-sm text-muted-foreground">
        <div className="flex gap-3"><ShieldAlert className="size-5 shrink-0 text-warning" aria-hidden="true" /><p>Do not include passwords, PINs, one-time passwords, recovery phrases, card security codes, or private keys.</p></div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="anonymousNarrative">Describe the cybersecurity incident</Label>
        <p className="text-sm text-muted-foreground">Include what happened, what was affected, when you noticed it, the impact, and whether it is still happening.</p>
        <Textarea id="anonymousNarrative" value={text} onChange={(event) => setText(event.target.value)} minLength={30} maxLength={10_000} rows={11} placeholder="Describe the incident in your own words…" />
        <p className="text-right text-xs text-muted-foreground">{text.length.toLocaleString()} / 10,000</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="anonymousIncidentDate">When did it happen? <span className="font-normal text-muted-foreground">(optional)</span></Label>
        <DatePicker id="anonymousIncidentDate" value={incidentDate} onChange={setIncidentDate} max={utcToday()} placeholder="Choose an incident date" />
      </div>
      <div className="space-y-4 rounded-xl border border-border bg-background p-5">
        <Declaration checked={privacy} onChange={setPrivacy} label="I understand that CyberXTalk will securely process this information to review the incident." />
        <Declaration checked={accuracy} onChange={setAccuracy} label="I confirm that this information is true and accurate to the best of my knowledge." />
      </div>
      <Button className="w-full" size="lg" type="submit" disabled={submitting}>{submitting ? "Submitting securely…" : "Submit anonymous report"}</Button>
    </form>
  );
}

function Declaration({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return <label className="flex cursor-pointer items-start gap-3 text-sm"><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="mt-0.5 size-4 accent-primary" /><span>{label}</span></label>;
}

function utcToday(): Date {
  const now = new Date();
  return new Date(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 12);
}
