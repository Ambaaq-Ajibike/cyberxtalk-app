import { v2 as cloudinary } from "cloudinary";
import { NextResponse } from "next/server";
import { requireReportPrincipal } from "@/application/identity/get-principal";
import { getEnvironment } from "@/config/env";
import { ApplicationError } from "@/domain/shared/application-error";
import { prisma } from "@/infrastructure/database/prisma";
import { withApiLogging } from "@/lib/api-response";
import { uploadAuthorizationSchema } from "@/validation/evidence";

export async function POST(
  request: Request,
  context: { params: Promise<{ reportId: string }> },
): Promise<Response> {
  return withApiLogging(request, "authorize-evidence-upload", async () => {
    const { reportId } = await context.params;
    const { principal } = await requireReportPrincipal(request, reportId);
    const input = uploadAuthorizationSchema.parse(await request.json());
    const report = await prisma.report.findFirst({
      where: {
        id: reportId,
        reporterId: principal.userId,
        status: "DRAFT",
      },
      select: { id: true },
    });
    if (!report) {
      throw new ApplicationError(
        "RESOURCE_NOT_FOUND",
        "An eligible report draft was not found.",
      );
    }
    const mimeType = normalizeMimeType(input.mimeType);
    assertSupportedMedia(input.kind, mimeType);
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
    const evidence = await prisma.evidenceItem.create({
      data: {
        reportId,
        kind: input.kind,
        originalName: input.originalName,
        mimeType,
        sizeBytes: input.sizeBytes,
      },
    });
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = `${environment.CLOUDINARY_FOLDER}/${principal.userId}/${reportId}`;
    const publicId = evidence.id;
    const resourceType = mimeType.startsWith("audio/")
      ? "video"
      : mimeType.startsWith("image/")
        ? "image"
        : "raw";
    const signature = cloudinary.utils.api_sign_request(
      {
        folder,
        public_id: publicId,
        timestamp,
        type: "authenticated",
      },
      environment.CLOUDINARY_API_SECRET,
    );
    return NextResponse.json({
      evidenceId: evidence.id,
      uploadUrl: `https://api.cloudinary.com/v1_1/${environment.CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`,
      fields: {
        api_key: environment.CLOUDINARY_API_KEY,
        timestamp,
        signature,
        folder,
        public_id: publicId,
        type: "authenticated",
      },
      resourceType,
    });
  });
}

function assertSupportedMedia(kind: string, mimeType: string): void {
  const allowedVoice = [
    "audio/webm",
    "audio/mpeg",
    "audio/mp4",
    "audio/wav",
    "audio/ogg",
  ];
  const allowedEvidence = [
    ...allowedVoice,
    "image/png",
    "image/jpeg",
    "image/webp",
    "application/pdf",
  ];
  const allowed = kind === "VOICE_NARRATIVE" ? allowedVoice : allowedEvidence;
  if (!allowed.includes(mimeType)) {
    throw new ApplicationError(
      "UNSUPPORTED_MEDIA",
      "This file type is not supported.",
    );
  }
}

function normalizeMimeType(mimeType: string): string {
  return mimeType.split(";", 1)[0]?.trim().toLowerCase() ?? "";
}
