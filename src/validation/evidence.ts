import { z } from "zod";

export const uploadAuthorizationSchema = z.object({
  kind: z.enum(["VOICE_NARRATIVE", "SUPPORTING_EVIDENCE"]),
  originalName: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(1).max(100),
  sizeBytes: z.number().int().positive().max(25 * 1024 * 1024),
});

export const completeUploadSchema = z.object({
  evidenceId: z.uuid(),
  publicId: z.string().min(1).max(500),
  resourceType: z.enum(["image", "video", "raw"]),
  recordedDurationSeconds: z.number().int().min(1).max(300).optional(),
});
