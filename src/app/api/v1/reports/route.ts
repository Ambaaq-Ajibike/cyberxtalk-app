import { NextResponse } from "next/server";
import { container } from "@/composition/container";
import { requireVerifiedPrincipal } from "@/application/identity/get-principal";
import { createReportSchema } from "@/validation/reports";
import { withApiLogging } from "@/lib/api-response";
import { reportStatuses } from "@/domain/reporting/report-types";

export async function GET(request: Request): Promise<Response> {
  return withApiLogging(request, "list-reports", async () => {
    const principal = await requireVerifiedPrincipal();
    const url = new URL(request.url);
    const rawStatus = url.searchParams.get("status");
    const status = reportStatuses.find((item) => item === rawStatus);
    const cursor = url.searchParams.get("cursor") ?? undefined;
    const page = await container.reports.list(principal, {
      ...(status ? { status } : {}),
      ...(cursor ? { cursor } : {}),
    });
    return NextResponse.json(page);
  });
}

export async function POST(request: Request): Promise<Response> {
  return withApiLogging(request, "create-report-draft", async () => {
    const principal = await requireVerifiedPrincipal();
    const input = createReportSchema.parse(await request.json());
    const report = await container.reports.createDraft(
      principal,
      input.narrativeChannel,
    );
    return NextResponse.json(report, { status: 201 });
  });
}
