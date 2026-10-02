import { getTranslations } from "@/i18n/server";
import Link from "next/link";
import { FilePlus2, ShieldCheck } from "lucide-react";
import { requirePrincipal } from "@/application/identity/get-principal";
import { ReporterOverview } from "@/features/reports/reporter-overview";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default async function DashboardPage() {
  const t = await getTranslations();
  const principal = await requirePrincipal();
  if (principal.role === "ADMINISTRATOR") {
    const { redirect } = await import("next/navigation");
    redirect("/admin");
  }
  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-primary">{t("Reporter dashboard")}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">
            {t("Welcome,")}{" "}{principal.name.split(" ")[0]}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {t("Submit a new incident or follow the status of an existing report.")}{" "}</p>
        </div>
        <Link href="/reports/new" className={cn(buttonVariants())}>
          <FilePlus2 className="size-4" aria-hidden="true" />
          {t("New report")}{" "}</Link>
      </section>
      {!principal.emailVerified ? (
        <div className="rounded-xl border border-warning/30 bg-warning/5 p-5">
          <div className="flex gap-3">
            <ShieldCheck className="size-5 text-warning" aria-hidden="true" />
            <div>
              <h2 className="font-semibold">{t("Verify your email")}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("Email verification is required before you can submit a report.")}{" "}</p>
            </div>
          </div>
        </div>
      ) : null}
      <ReporterOverview />
    </div>
  );
}
