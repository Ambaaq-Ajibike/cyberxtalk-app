import { NextResponse } from "next/server";
import { requireVerifiedPrincipal } from "@/application/identity/get-principal";
import { container } from "@/composition/container";
import { withApiLogging } from "@/lib/api-response";
import { clarificationResponseSchema } from "@/validation/reports";

export async function POST(
  request: Request,
  context: { params: Promise<{ clarificationId: string }> },
): Promise<Response> {
  return withApiLogging(request, "answer-clarification", async (correlationId) => {
    const principal = await requireVerifiedPrincipal();
    const { clarificationId } = await context.params;
    const input = clarificationResponseSchema.parse(await request.json());
    const report = await container.reports.respondToClarification(principal, {
      clarificationId,
      response: input.response,
      correlationId,
    });
    return NextResponse.json(report);
  });
}
