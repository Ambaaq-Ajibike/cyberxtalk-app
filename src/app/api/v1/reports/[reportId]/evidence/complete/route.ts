import { createHash } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { NextResponse } from "next/server";
import { requireReportPrincipal } from "@/application/identity/get-principal";
import { getEnvironment } from "@/config/env";
import { ApplicationError } from "@/domain/shared/application-error";
import { prisma } from "@/infrastructure/database/prisma";
import { withApiLogging } from "@/lib/api-response";
import { completeUploadSchema } from "@/validation/evidence";

export async function POST(
  request: Request,
  context: { params: Promise<{ reportId: string }> },
): Promise<Response> {
  return withApiLogging(request, "complete-evidence-upload", async () => {
    const { reportId } = await context.params;
    const { principal } = await requireReportPrincipal(request, reportId);
    const input = completeUploadSchema.parse(await request.json());
    const evidence = await prisma.evidenceItem.findFirst({
      where: {
        id: input.evidenceId,
        reportId,
        report: { reporterId: principal.userId, status: "DRAFT" },
      },
    });
    if (!evidence) {
      throw new ApplicationError("RESOURCE_NOT_FOUND", "Evidence item not found.");
    }
    const environment = getEnvironment();
    if (
      !environment.CLOUDINARY_CLOUD_NAME ||
      !environment.CLOUDINARY_API_KEY ||
      !environment.CLOUDINARY_API_SECRET
    ) {
      throw new ApplicationError(
        "PROVIDER_UNAVAILABLE",
        "File storage is not configured.",
      );
    }
    cloudinary.config({
      cloud_name: environment.CLOUDINARY_CLOUD_NAME,
      api_key: environment.CLOUDINARY_API_KEY,
      api_secret: environment.CLOUDINARY_API_SECRET,
      secure: true,
    });
    const resource = await cloudinary.api.resource(input.publicId, {
      resource_type: input.resourceType,
      type: "authenticated",
      image_metadata: false,
    });
    if (resource.bytes > 25 * 1024 * 1024) {
      throw new ApplicationError("PAYLOAD_TOO_LARGE", "The uploaded file is too large.");
    }
    const providerDuration =
      typeof resource.duration === "number" && resource.duration > 0
        ? Math.round(resource.duration)
        : null;
    const duration = providerDuration ?? input.recordedDurationSeconds ?? null;
    if (
      evidence.kind === "VOICE_NARRATIVE" &&
      (!duration || duration < 3 || duration > 300)
    ) {
      await prisma.evidenceItem.update({
        where: { id: evidence.id },
        data: {
          status: "REJECTED",
          rejectionReason: "Voice duration must be between 3 and 300 seconds.",
        },
      });
      throw new ApplicationError(
        "VALIDATION_FAILED",
        "Voice reports must be between 3 seconds and 5 minutes.",
      );
    }
    const updated = await prisma.$transaction(async (transaction) => {
      if (evidence.kind === "VOICE_NARRATIVE") {
        await transaction.evidenceItem.updateMany({
          where: {
            reportId,
            kind: "VOICE_NARRATIVE",
            status: "AVAILABLE",
            id: { not: evidence.id },
          },
          data: {
            status: "REJECTED",
            rejectionReason: "Replaced by a newer voice recording.",
            deletedAt: new Date(),
          },
        });
      }
      return transaction.evidenceItem.update({
        where: { id: evidence.id },
        data: {
          status:
            evidence.kind === "VOICE_NARRATIVE" ||
            evidence.mimeType.startsWith("image/")
              ? "AVAILABLE"
              : "VERIFYING",
          cloudinaryPublicId: input.publicId,
          cloudinaryResourceType: input.resourceType,
          sizeBytes: resource.bytes,
          durationSeconds: duration,
          integrityHash: createHash("sha256")
            .update(`${input.publicId}:${resource.version}:${resource.bytes}`)
            .digest("hex"),
          verifiedAt: new Date(),
        },
      });
    });
    return NextResponse.json({
      id: updated.id,
      status: updated.status,
      durationSeconds: updated.durationSeconds,
    });
  });
}
