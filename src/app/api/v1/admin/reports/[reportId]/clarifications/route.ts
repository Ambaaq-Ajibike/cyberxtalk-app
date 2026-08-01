import { NextResponse } from "next/server";
import { requireAdministrator } from "@/application/identity/get-principal";
import { container } from "@/composition/container";
import { withApiLogging } from "@/lib/api-response";
import { clarificationRequestSchema } from "@/validation/reports";

export async function POST(
  request: Request,
  context: { params: Promise<{ reportId: string }> },
): Promise<Response> {
  return withApiLogging(request, "request-clarification", async (correlationId) => {
    const principal = await requireAdministrator();
    const { reportId } = await context.params;
    const input = clarificationRequestSchema.parse(await request.json());
    const report = await container.reports.requestClarification(principal, {
      reportId,
      question: input.question,
      expectedVersion: input.expectedVersion,
      correlationId,
    });
    return NextResponse.json(report);
  });
}
