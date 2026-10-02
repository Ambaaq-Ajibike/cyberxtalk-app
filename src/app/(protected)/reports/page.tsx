import { getTranslations } from "@/i18n/server";
import Link from "next/link";
import { FilePlus2 } from "lucide-react";
import { ReportList } from "@/features/reports/report-list";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default async function ReportsPage() {
  const t = await getTranslations();
  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{t("My reports")}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {t("View draft, processing, review, and resolution statuses.")}{" "}</p>
        </div>
        <Link href="/reports/new" className={cn(buttonVariants())}>
          <FilePlus2 className="size-4" aria-hidden="true" />
          {t("New report")}{" "}</Link>
      </div>
      <ReportList />
    </div>
  );
}
