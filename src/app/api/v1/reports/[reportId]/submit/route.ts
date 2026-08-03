import { NextResponse } from "next/server";
import { container } from "@/composition/container";
import { requireReportPrincipal } from "@/application/identity/get-principal";
import { anonymousReportCookie } from "@/infrastructure/auth/anonymous-report-capability";
import { submitReportSchema } from "@/validation/reports";
import { withApiLogging } from "@/lib/api-response";

export async function POST(
  request: Request,
  context: { params: Promise<{ reportId: string }> },
): Promise<Response> {
  return withApiLogging(request, "submit-report", async (correlationId) => {
    const { reportId } = await context.params;
    const { principal, anonymous } = await requireReportPrincipal(request, reportId);
    const input = submitReportSchema.parse(await request.json());
    const report = await container.reports.submit(
      principal,
      reportId,
      input,
      correlationId,
    );
    const response = NextResponse.json(report);
    if (anonymous) {
      response.cookies.set(anonymousReportCookie, "", {
        path: `/api/v1/reports/${reportId}`,
        maxAge: 0,
      });
    }
    return response;
  });
}
