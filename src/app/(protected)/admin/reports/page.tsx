import { getTranslations } from "@/i18n/server";
import { ReportList } from "@/features/reports/report-list";

export default async function AdminReportsPage() {
  const t = await getTranslations();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">{t("Report queue")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("Browse submitted reports or switch to the archive to retrieve closed cases.")}{" "}</p>
      </div>
      <ReportList admin />
    </div>
  );
}
