import { NextResponse } from "next/server";
import { container } from "@/composition/container";
import { requireVerifiedPrincipal } from "@/application/identity/get-principal";
import { requestReviewSchema } from "@/validation/reports";
import { withApiLogging } from "@/lib/api-response";

export async function POST(
  request: Request,
  context: { params: Promise<{ reportId: string }> },
): Promise<Response> {
  return withApiLogging(request, "request-report-review", async (correlationId) => {
    const principal = await requireVerifiedPrincipal();
    const { reportId } = await context.params;
    const input = requestReviewSchema.parse(await request.json());
    const report = await container.reports.requestReview(principal, {
      reportId,
      reason: input.reason,
      expectedVersion: input.expectedVersion,
      correlationId,
    });
    return NextResponse.json(report);
  });
}
