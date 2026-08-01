import { NextResponse } from "next/server";
import { container } from "@/composition/container";
import { requireAdministrator } from "@/application/identity/get-principal";
import { adminStatusSchema } from "@/validation/reports";
import { withApiLogging } from "@/lib/api-response";

export async function POST(
  request: Request,
  context: { params: Promise<{ reportId: string }> },
): Promise<Response> {
  return withApiLogging(request, "admin-update-report-status", async (correlationId) => {
    const principal = await requireAdministrator();
    const { reportId } = await context.params;
    const current = await container.reports.get(principal, reportId);
    const input = adminStatusSchema.parse(await request.json());
    const report = await container.reports.adminTransition(principal, {
      reportId,
      expectedVersion: input.expectedVersion,
      from: current.status,
      to: input.status,
      reason: input.reason,
      correlationId,
    });
    return NextResponse.json(report);
  });
}
