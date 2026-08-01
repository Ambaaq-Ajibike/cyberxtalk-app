import { requireAdministrator } from "@/application/identity/get-principal";
import { ReportDetail } from "@/features/reports/report-detail";

export default async function AdminReportDetailPage({
  params,
}: {
  params: Promise<{ reportId: string }>;
}) {
  await requireAdministrator();
  const { reportId } = await params;
  return <ReportDetail reportId={reportId} admin />;
}
