import { getTranslations } from "@/i18n/server";
import { NewReportForm } from "@/features/reports/new-report-form";
import { Card } from "@/components/ui/card";

export default async function NewReportPage() {
  const t = await getTranslations();
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <p className="text-sm font-semibold text-primary">{t("New incident report")}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          {t("Report what happened")}{" "}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("Your report is saved securely and sent for processing only after you submit it.")}{" "}</p>
      </div>
      <Card className="p-5 sm:p-7">
        <NewReportForm />
      </Card>
    </div>
  );
}
