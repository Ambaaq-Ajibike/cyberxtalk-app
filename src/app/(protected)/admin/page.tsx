import { getTranslations } from "@/i18n/server";
import Link from "next/link";
import { ListChecks } from "lucide-react";
import { requireAdministrator } from "@/application/identity/get-principal";
import { AdminOverview } from "@/features/admin/admin-overview";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default async function AdminPage() {
  const t = await getTranslations();
  const principal = await requireAdministrator();
  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-primary">{t("Administrator dashboard")}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">
            {t("Incident review")}{" "}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {t("Welcome,")}{" "}{principal.name}{t(". Review processed reports and record internal decisions.")}{" "}</p>
        </div>
        <Link href="/admin/reports" className={cn(buttonVariants())}>
          <ListChecks className="size-4" aria-hidden="true" />
          {t("Open report queue")}{" "}</Link>
      </section>
      <AdminOverview />
    </div>
  );
}
