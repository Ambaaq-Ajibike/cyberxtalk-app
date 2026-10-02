import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "@/i18n/server";
import { formatLocales } from "@/i18n/config";
import { enumLabel } from "@/i18n/labels";
import { listPublicArchive } from "@/infrastructure/database/public-archive-store";
import { parsePagination } from "@/lib/pagination";
import { PublicSiteFrame } from "@/features/public/public-shell";
import { ServerPagination } from "@/components/data-display/server-pagination";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("Public archive"), alternates: { canonical: "/archive" } };
}
export default async function ArchivePage({ searchParams }: { searchParams: Promise<{ page?: string; pageSize?: string }> }) {
  const t = await getTranslations();
  const locale = formatLocales[await getLocale()];
  const paging = parsePagination(await searchParams);
  const result = await listPublicArchive(paging.page, paging.pageSize);
  return <PublicSiteFrame>
    <section className="cyber-grid border-b px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-7xl"><h1 className="text-4xl font-semibold">{t("Public archive")}</h1>
        <p className="mt-4 max-w-3xl text-muted-foreground">{t("Browse archived incident reports and their contents. No account is required.")}</p>
      </div>
    </section>
    <section className="mx-auto w-full max-w-7xl space-y-8 px-4 py-10 sm:px-6">
      {result.items.length === 0 ? <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">{t("No archived reports are available yet.")}</p> : <div className="grid gap-4 md:grid-cols-2">
        {result.items.map((report) => <article key={report.id} className="rounded-xl border bg-card p-6">
          <h2 className="font-mono text-lg font-semibold"><Link className="text-primary hover:underline" href={`/archive/${report.id}`}>{report.reference}</Link></h2>
          <p className="mt-3">{enumLabel(report.approvedCategory ?? "UNKNOWN", t)}</p>
          <p className="mt-2 text-sm text-muted-foreground">{t("Archived")}: {report.archivedAt ? new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(report.archivedAt) : t("Not provided")}</p>
          <Link href={`/archive/${report.id}`} className="mt-5 inline-block font-medium text-primary hover:underline">{t("View report")}</Link>
        </article>)}
      </div>}
      <ServerPagination basePath="/archive" {...result} />
    </section>
  </PublicSiteFrame>;
}
