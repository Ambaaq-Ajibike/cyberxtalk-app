import "server-only";
import { v2 as cloudinary } from "cloudinary";
import { getEnvironment } from "@/config/env";
import { ApplicationError } from "@/domain/shared/application-error";

export async function streamEvidence(request: Request, evidence: { cloudinaryPublicId: string; cloudinaryResourceType: string | null; mimeType: string }): Promise<Response> {
  const environment = getEnvironment();
  if (
    !environment.CLOUDINARY_CLOUD_NAME ||
    !environment.CLOUDINARY_API_KEY ||
    !environment.CLOUDINARY_API_SECRET
  ) {
    throw new ApplicationError(
      "PROVIDER_UNAVAILABLE",
      "Evidence delivery is not configured.",
    );
  }
  cloudinary.config({
    cloud_name: environment.CLOUDINARY_CLOUD_NAME,
    api_key: environment.CLOUDINARY_API_KEY,
    api_secret: environment.CLOUDINARY_API_SECRET,
    secure: true,
  });
  const format = cloudinaryFormatForMimeType(evidence.mimeType);
  const signedUrl = cloudinary.url(evidence.cloudinaryPublicId, {
    resource_type: evidence.cloudinaryResourceType ?? "video",
    type: "authenticated",
    ...(format ? { format } : {}),
    sign_url: true,
    secure: true,
  });
  const range = request.headers.get("range");
  const upstream = await fetch(signedUrl, {
    ...(range ? { headers: { Range: range } } : {}),
    cache: "no-store",
  });
  if (!upstream.ok && upstream.status !== 206) {
    throw new ApplicationError(
      "PROVIDER_UNAVAILABLE",
      "The saved evidence is temporarily unavailable.",
    );
  }

  const headers = new Headers();
  for (const name of [
    "accept-ranges",
    "content-length",
    "content-range",
    "content-type",
    "etag",
    "last-modified",
  ]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set("Cache-Control", "private, no-store");
  headers.set("Content-Disposition", "inline");
  headers.set("X-Content-Type-Options", "nosniff");

  return new Response(upstream.body, {
    status: upstream.status,
    headers,
  });
}

function cloudinaryFormatForMimeType(mimeType: string): string | undefined {
  const normalized = mimeType.split(";", 1)[0]?.trim().toLowerCase();
  switch (normalized) {
    case "audio/webm":
    case "video/webm":
      return "webm";
    case "audio/mp4":
    case "video/mp4":
      return "mp4";
    case "audio/mpeg":
      return "mp3";
    case "audio/ogg":
      return "ogg";
    case "audio/wav":
    case "audio/x-wav":
      return "wav";
    case "image/png":
      return "png";
    case "image/jpeg":
      return "jpg";
    case "image/webp":
      return "webp";
    default:
      return undefined;
  }
}
