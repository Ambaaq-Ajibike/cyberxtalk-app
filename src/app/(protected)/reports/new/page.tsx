import { NewReportForm } from "@/features/reports/new-report-form";
import { Card } from "@/components/ui/card";

export default function NewReportPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <p className="text-sm font-semibold text-primary">New incident report</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          Report what happened
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your report is saved securely and sent for processing only after you
          submit it.
        </p>
      </div>
      <Card className="p-5 sm:p-7">
        <NewReportForm />
      </Card>
    </div>
  );
}
