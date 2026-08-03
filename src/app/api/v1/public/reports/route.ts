import { NextResponse } from "next/server";
import { container } from "@/composition/container";
import { createReportSchema } from "@/validation/reports";
import { withApiLogging } from "@/lib/api-response";
import { enforceRateLimit, getRequestIdentifier } from "@/infrastructure/auth/rate-limiter";
import { anonymousReportCookie, createAnonymousReportCapability } from "@/infrastructure/auth/anonymous-report-capability";

export async function POST(request: Request): Promise<Response> {
  return withApiLogging(request, "create-anonymous-report-draft", async () => {
    await enforceRateLimit({
      scope: "reports:anonymous",
      identifier: getRequestIdentifier(request),
      limit: 5,
      windowMs: 60 * 60 * 1000,
    });
    const input = createReportSchema.parse(await request.json());
    const created = await container.reports.createAnonymousDraft(input.narrativeChannel);
    const response = NextResponse.json(created.report, { status: 201 });
    response.cookies.set(anonymousReportCookie, createAnonymousReportCapability(created.reporterId, created.report.id), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: `/api/v1/reports/${created.report.id}`,
      maxAge: 2 * 60 * 60,
    });
    return response;
  });
}
