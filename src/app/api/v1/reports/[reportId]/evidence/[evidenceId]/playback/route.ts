import { streamEvidence } from "@/infrastructure/storage/stream-evidence";
import { requireVerifiedPrincipal } from "@/application/identity/get-principal";
import { ApplicationError } from "@/domain/shared/application-error";
import { prisma } from "@/infrastructure/database/prisma";
import { withApiLogging } from "@/lib/api-response";

export async function GET(
  request: Request,
  context: {
    params: Promise<{ reportId: string; evidenceId: string }>;
  },
): Promise<Response> {
  return withApiLogging(request, "play-voice-evidence", async () => {
    const principal = await requireVerifiedPrincipal();
    const { reportId, evidenceId } = await context.params;
    const evidence = await prisma.evidenceItem.findFirst({
      where: {
        id: evidenceId,
        reportId,
        kind: { in: ["VOICE_NARRATIVE", "SUPPORTING_EVIDENCE"] },
        status: "AVAILABLE",
        deletedAt: null,
        ...(principal.role === "ADMINISTRATOR"
          ? {}
          : { report: { reporterId: principal.userId } }),
      },
      select: {
        cloudinaryPublicId: true,
        cloudinaryResourceType: true,
        mimeType: true,
      },
    });
    if (!evidence?.cloudinaryPublicId) {
      throw new ApplicationError(
        "RESOURCE_NOT_FOUND",
        "The report evidence was not found.",
      );
    }

    return streamEvidence(request, { ...evidence, cloudinaryPublicId: evidence.cloudinaryPublicId });
  });
}
