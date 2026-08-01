import { ReportList } from "@/features/reports/report-list";

export default function AdminReportsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Report queue</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          All submitted reports, ordered by their latest activity.
        </p>
      </div>
      <ReportList admin />
    </div>
  );
}
