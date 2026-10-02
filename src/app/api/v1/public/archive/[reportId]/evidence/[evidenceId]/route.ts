import { getPublicArchivedEvidence } from "@/infrastructure/database/public-archive-store";
import { streamEvidence } from "@/infrastructure/storage/stream-evidence";
import { ApplicationError } from "@/domain/shared/application-error";
import { withApiLogging } from "@/lib/api-response";

export async function GET(request: Request, context: { params: Promise<{ reportId: string; evidenceId: string }> }): Promise<Response> {
  return withApiLogging(request, "public-archive-evidence", async () => {
    const { reportId, evidenceId } = await context.params;
    const evidence = await getPublicArchivedEvidence(reportId, evidenceId);
    if (!evidence?.cloudinaryPublicId) throw new ApplicationError("RESOURCE_NOT_FOUND", "The report evidence was not found.");
    return streamEvidence(request, { ...evidence, cloudinaryPublicId: evidence.cloudinaryPublicId });
  });
}
