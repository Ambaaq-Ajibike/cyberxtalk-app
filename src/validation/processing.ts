import { z } from "zod";

export const processSubmittedReportJobSchema = z.object({
  reportId: z.uuid(),
  processingRunId: z.uuid(),
  schemaVersion: z.literal(1),
});

export const sendNotificationJobSchema = z.object({
  notificationId: z.uuid(),
  actionUrl: z.url().optional(),
  verificationUrl: z.url().optional(),
  schemaVersion: z.literal(1),
});

export const deleteCloudinaryAssetsJobSchema = z.object({
  schemaVersion: z.literal(1),
  assets: z
    .array(
      z.object({
        publicId: z.string().min(1).max(500),
        resourceType: z.string().min(1).max(30),
      }),
    )
    .min(1)
    .max(20),
});

export const languageProcessingSchema = z.object({
  detectedLanguage: z.enum(["en", "yo", "ha", "ig", "pcm", "mixed", "other", "und"]),
  confidence: z.number().min(0).max(1),
  englishTranslation: z.string().trim().min(1).max(20_000).nullable(),
  normalizedText: z.string().trim().min(1).max(20_000),
  uncertain: z.boolean(),
  reviewReason: z.string().max(2_000).nullable(),
});

export const aiProcessingResultSchema = z.object({
  relevance: z.object({
    outcome: z.enum(["CYBER_RELATED", "UNCERTAIN", "OUT_OF_SCOPE"]),
    confidence: z.number().min(0).max(1),
    reasonCode: z.string().min(1).max(100),
    reporterExplanation: z.string().min(1).max(1_000),
    internalExplanation: z.string().min(1).max(2_000),
  }),
  classification: z
    .object({
      category: z.enum([
        "PHISHING_SOCIAL_ENGINEERING",
        "ACCOUNT_COMPROMISE",
        "MALWARE",
        "RANSOMWARE",
        "ONLINE_FINANCIAL_FRAUD",
        "IDENTITY_THEFT_IMPERSONATION",
        "CYBERSTALKING_HARASSMENT_THREATS",
        "DATA_BREACH_PRIVACY",
        "SIM_SWAP_TELECOM_ABUSE",
        "VULNERABILITY_REPORT",
        "DENIAL_OF_SERVICE",
        "WEBSITE_DEFACEMENT",
        "GOVERNMENT_PUBLIC_SYSTEM",
        "OTHER_CYBER_INCIDENT",
        "UNKNOWN",
      ]),
      categoryConfidence: z.number().min(0).max(1),
      severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
      severityConfidence: z.number().min(0).max(1),
      urgency: z.enum(["ROUTINE", "PROMPT", "URGENT", "IMMEDIATE"]),
      urgencyConfidence: z.number().min(0).max(1),
      summary: z.string().min(1).max(2_000),
      explanation: z.string().max(2_000),
      sensitivityFlags: z.array(z.string().min(1).max(100)).max(20),
    })
    .nullable(),
});

export type AiProcessingResult = z.infer<typeof aiProcessingResultSchema>;

export function validateLanguageResult(input: unknown) {
  const result = languageProcessingSchema.parse(input);
  if (result.detectedLanguage !== "en" && !result.englishTranslation) {
    throw new Error("Non-English and mixed narratives require an English translation.");
  }
  return result;
}
