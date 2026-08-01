import { NextResponse } from "next/server";
import { container } from "@/composition/container";
import { requireAdministrator } from "@/application/identity/get-principal";
import { adminClassificationSchema } from "@/validation/reports";
import { withApiLogging } from "@/lib/api-response";

export async function POST(
  request: Request,
  context: { params: Promise<{ reportId: string }> },
): Promise<Response> {
  return withApiLogging(request, "admin-update-classification", async (correlationId) => {
    const principal = await requireAdministrator();
    const { reportId } = await context.params;
    const input = adminClassificationSchema.parse(await request.json());
    const report = await container.reports.updateClassification(principal, {
      reportId,
      administratorId: principal.userId,
      expectedVersion: input.expectedVersion,
      category: input.category,
      severity: input.severity,
      urgency: input.urgency,
      reason: input.reason,
      correlationId,
    });
    return NextResponse.json(report);
  });
}
