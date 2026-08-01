import type { Task } from "graphile-worker";
import { v2 as cloudinary } from "cloudinary";
import { getEnvironment } from "@/config/env";
import { ApplicationError } from "@/domain/shared/application-error";
import { getLogger } from "@/infrastructure/observability/logger";
import { deleteCloudinaryAssetsJobSchema } from "@/validation/processing";

export const deleteCloudinaryAssetsTask: Task = async (payload) => {
  const command = deleteCloudinaryAssetsJobSchema.parse(payload);
  const environment = getEnvironment();
  if (
    !environment.CLOUDINARY_CLOUD_NAME ||
    !environment.CLOUDINARY_API_KEY ||
    !environment.CLOUDINARY_API_SECRET
  ) {
    throw new ApplicationError(
      "PROVIDER_UNAVAILABLE",
      "Cloudinary cleanup is not configured.",
    );
  }
  cloudinary.config({
    cloud_name: environment.CLOUDINARY_CLOUD_NAME,
    api_key: environment.CLOUDINARY_API_KEY,
    api_secret: environment.CLOUDINARY_API_SECRET,
    secure: true,
  });

  for (const asset of command.assets) {
    await cloudinary.uploader.destroy(asset.publicId, {
      resource_type: asset.resourceType,
      type: "authenticated",
      invalidate: true,
    });
  }
  getLogger().info({
    event: "draft.assets.deleted",
    provider: "CLOUDINARY",
    assetCount: command.assets.length,
  });
};
