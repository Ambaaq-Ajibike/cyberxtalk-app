import { NextResponse } from "next/server";
import { container } from "@/composition/container";
import { requireReportPrincipal, requireVerifiedPrincipal } from "@/application/identity/get-principal";
import {
  deleteDraftSchema,
  updateDraftSchema,
} from "@/validation/reports";
import { withApiLogging } from "@/lib/api-response";

export async function GET(
  request: Request,
  context: { params: Promise<{ reportId: string }> },
): Promise<Response> {
  return withApiLogging(request, "get-report", async () => {
    const { reportId } = await context.params;
    const { principal } = await requireReportPrincipal(request, reportId);
    const report = await container.reports.get(principal, reportId);
    return NextResponse.json(report);
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ reportId: string }> },
): Promise<Response> {
  return withApiLogging(request, "update-report-draft", async () => {
    const { reportId } = await context.params;
    const { principal } = await requireReportPrincipal(request, reportId);
    const body: unknown = await request.json();
    const input = updateDraftSchema.parse(body);
    const expectedVersion =
      typeof body === "object" &&
      body !== null &&
      "expectedVersion" in body &&
      typeof body.expectedVersion === "number"
        ? body.expectedVersion
        : 0;
    const report = await container.reports.updateDraft(
      principal,
      reportId,
      expectedVersion,
      input,
    );
    return NextResponse.json(report);
  });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ reportId: string }> },
): Promise<Response> {
  return withApiLogging(request, "delete-report-draft", async () => {
    const principal = await requireVerifiedPrincipal();
    const { reportId } = await context.params;
    const input = deleteDraftSchema.parse(await request.json());
    await container.reports.deleteDraft(
      principal,
      reportId,
      input.expectedVersion,
    );
    return new NextResponse(null, { status: 204 });
  });
}
