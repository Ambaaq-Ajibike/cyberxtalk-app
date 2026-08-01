import Link from "next/link";
import { ListChecks } from "lucide-react";
import { requireAdministrator } from "@/application/identity/get-principal";
import { AdminOverview } from "@/features/admin/admin-overview";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default async function AdminPage() {
  const principal = await requireAdministrator();
  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-primary">Administrator dashboard</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">
            Incident review
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Welcome, {principal.name}. Review processed reports and record internal decisions.
          </p>
        </div>
        <Link href="/admin/reports" className={cn(buttonVariants())}>
          <ListChecks className="size-4" aria-hidden="true" />
          Open report queue
        </Link>
      </section>
      <AdminOverview />
    </div>
  );
}
