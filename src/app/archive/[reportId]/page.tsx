import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "@/i18n/server";
import { formatLocales } from "@/i18n/config";
import { enumLabel } from "@/i18n/labels";
import { getPublicArchivedReport } from "@/infrastructure/database/public-archive-store";
import { PublicSiteFrame } from "@/features/public/public-shell";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("Archived report"), alternates: { canonical: null } };
}
export default async function ArchivedReportPage({ params }: { params: Promise<{ reportId: string }> }) {
  const { reportId } = await params;
  const report = await getPublicArchivedReport(reportId);
  if (!report) notFound();
  const t = await getTranslations();
  const locale = formatLocales[await getLocale()];
  const date = (value: Date | null) => value ? new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short", timeZone: "UTC" }).format(value) : t("Not provided");
  const processing = report.processingRuns[0];
  const classification = report.classifications[0];
  const blocks = [
    { title: t("Original report"), content: report.versions[0]?.originalText },
    { title: t("Voice transcript"), content: processing?.transcripts[0]?.text },
    { title: t("English translation"), content: processing?.translations[0]?.text ?? processing?.normalizedText },
    { title: t("Summary"), content: classification?.summary },
    { title: t("Explanation"), content: classification?.explanation },
  ];
  return <PublicSiteFrame><article className="mx-auto w-full max-w-4xl space-y-8 px-4 py-12 sm:px-6">
    <Link href="/archive" className="text-primary hover:underline">{t("Back to archive")}</Link>
    <header><p className="text-sm font-medium text-primary">{t("Archived report")}</p><h1 className="mt-2 break-all text-3xl font-semibold">{report.reference}</h1>
      <p className="mt-4 text-sm text-muted-foreground">{t("Public report contents are shown as submitted or recorded. They have not been independently verified.")}</p>
    </header>
    <dl className="grid gap-5 rounded-xl border bg-card p-6 sm:grid-cols-2">
      {[
        [t("Submitted"), date(report.submittedAt)], [t("Archived"), date(report.archivedAt)],
        [t("Category"), enumLabel(report.approvedCategory ?? classification?.category ?? "UNKNOWN", t)],
        [t("Severity"), enumLabel(report.approvedSeverity ?? classification?.severity ?? "UNKNOWN", t)],
        [t("Urgency"), enumLabel(report.approvedUrgency ?? classification?.urgency ?? "UNKNOWN", t)],
        [t("Reported or discovered"), report.incidentDate ? new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${report.incidentDate}T00:00:00Z`)) : date(report.incidentOccurredAtUtc)],
      ].map(([label, value]) => <div key={label}><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-1 font-medium">{value}</dd></div>)}
    </dl>
    {blocks.filter((block) => block.content).map((block) => <section key={block.title} className="rounded-xl border bg-card p-6"><h2 className="text-xl font-semibold">{block.title}</h2><p className="mt-4 whitespace-pre-wrap break-words leading-7">{block.content}</p></section>)}
    {report.evidence.length > 0 && <section><h2 className="text-xl font-semibold">{t("Supporting evidence")}</h2><div className="mt-4 grid gap-5">
      {report.evidence.map((item) => {
        const url = `/api/v1/public/archive/${encodeURIComponent(report.id)}/evidence/${encodeURIComponent(item.id)}`;
        return <figure key={item.id} className="rounded-xl border bg-card p-5">
          {item.kind === "VOICE_NARRATIVE" ? <audio controls preload="none" className="w-full" src={url}>{t("Your browser does not support audio playback.")}</audio> : <a href={url} target="_blank" rel="noreferrer"><Image src={url} alt={t("Supporting evidence: {name}", { name: item.originalName })} width={800} height={500} unoptimized className="max-h-96 w-full object-contain" /></a>}
          <figcaption className="mt-3 break-all text-sm text-muted-foreground">{item.originalName}</figcaption>
        </figure>;
      })}
    </div></section>}
    {report.clarifications.length > 0 && <section><h2 className="text-xl font-semibold">{t("Additional information")}</h2>{report.clarifications.map((item) => <div key={item.id} className="mt-4 rounded-xl border p-5"><p className="whitespace-pre-wrap break-words font-medium">{item.question}</p><p className="mt-3 whitespace-pre-wrap break-words">{item.response?.response ?? t("Awaiting reporter response")}</p></div>)}</section>}
    <section><h2 className="text-xl font-semibold">{t("Status history")}</h2><ol className="mt-4 space-y-4">{report.statusHistory.map((item) => <li key={item.id} className="rounded-xl border p-5"><h3 className="font-semibold">{enumLabel(item.newStatus, t)}</h3><p className="mt-2 whitespace-pre-wrap break-words">{item.reason}</p><time dateTime={item.createdAt.toISOString()} className="mt-3 block text-sm text-muted-foreground">{date(item.createdAt)} UTC</time></li>)}</ol></section>
  </article></PublicSiteFrame>;
}
