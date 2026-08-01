import { NextResponse } from "next/server";
import { container } from "@/composition/container";
import { requireVerifiedPrincipal } from "@/application/identity/get-principal";
import { submitReportSchema } from "@/validation/reports";
import { withApiLogging } from "@/lib/api-response";

export async function POST(
  request: Request,
  context: { params: Promise<{ reportId: string }> },
): Promise<Response> {
  return withApiLogging(request, "submit-report", async (correlationId) => {
    const principal = await requireVerifiedPrincipal();
    const { reportId } = await context.params;
    const input = submitReportSchema.parse(await request.json());
    const report = await container.reports.submit(
      principal,
      reportId,
      input,
      correlationId,
    );
    return NextResponse.json(report);
  });
}
