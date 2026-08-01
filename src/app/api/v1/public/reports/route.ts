import { NextResponse } from "next/server";
import { container } from "@/composition/container";
import { anonymousReportSchema } from "@/validation/reports";
import { withApiLogging } from "@/lib/api-response";
import { enforceRateLimit, getRequestIdentifier } from "@/infrastructure/auth/rate-limiter";

export async function POST(request: Request): Promise<Response> {
  return withApiLogging(request, "submit-anonymous-report", async (correlationId) => {
    await enforceRateLimit({
      scope: "reports:anonymous",
      identifier: getRequestIdentifier(request),
      limit: 5,
      windowMs: 60 * 60 * 1000,
    });
    const input = anonymousReportSchema.parse(await request.json());
    const report = await container.reports.submitAnonymous(input, correlationId);
    return NextResponse.json(
      { reference: report.reference, submittedAt: report.submittedAt },
      { status: 201 },
    );
  });
}
