import { NextResponse } from "next/server";
import { requireReportPrincipal } from "@/application/identity/get-principal";
import { ApplicationError } from "@/domain/shared/application-error";
import { prisma } from "@/infrastructure/database/prisma";
import { withApiLogging } from "@/lib/api-response";

export async function DELETE(
  request: Request,
  context: {
    params: Promise<{ reportId: string; evidenceId: string }>;
  },
): Promise<Response> {
  return withApiLogging(request, "delete-draft-evidence", async () => {
    const { reportId, evidenceId } = await context.params;
    const { principal } = await requireReportPrincipal(request, reportId);
    const result = await prisma.evidenceItem.updateMany({
      where: {
        id: evidenceId,
        reportId,
        kind: { in: ["VOICE_NARRATIVE", "SUPPORTING_EVIDENCE"] },
        deletedAt: null,
        report: {
          reporterId: principal.userId,
          status: "DRAFT",
        },
      },
      data: {
        status: "REJECTED",
        rejectionReason: "Removed by the reporter.",
        deletedAt: new Date(),
      },
    });
    if (result.count !== 1) {
      throw new ApplicationError(
        "RESOURCE_NOT_FOUND",
        "The draft evidence was not found.",
      );
    }
    return new NextResponse(null, { status: 204 });
  });
}
