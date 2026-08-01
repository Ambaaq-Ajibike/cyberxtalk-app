import { z } from "zod";

const optionalIncidentDate = z.object({
  precision: z.enum(["EXACT", "DATE_ONLY", "APPROXIMATE", "UNKNOWN"]),
  occurredAtUtc: z.iso.datetime().optional(),
  date: z.iso.date().optional(),
  timezone: z.string().max(80).optional(),
  utcOffsetMinutes: z.number().int().min(-840).max(840).optional(),
});

export const createReportSchema = z.object({
  narrativeChannel: z.enum(["TEXT", "VOICE"]),
});

export const anonymousReportSchema = z.object({
  text: z.string().trim().min(30).max(10_000),
  incidentDate: optionalIncidentDate.optional(),
  privacyAccepted: z.literal(true),
  accuracyAccepted: z.literal(true),
});

export type AnonymousReportInput = z.infer<typeof anonymousReportSchema>;

export const updateDraftSchema = z.object({
  narrativeChannel: z.enum(["TEXT", "VOICE"]),
  text: z.string().max(10_000).optional(),
  voiceEvidenceId: z.uuid().optional(),
  incidentDate: optionalIncidentDate.optional(),
});

export const submitReportSchema = z.object({
  expectedVersion: z.number().int().positive(),
  privacyAccepted: z.literal(true),
  accuracyAccepted: z.literal(true),
  privacyVersion: z.string().min(1).default("2026-07-30"),
  accuracyVersion: z.string().min(1).default("2026-07-30"),
});

export const deleteDraftSchema = z.object({
  expectedVersion: z.number().int().positive(),
});

export const requestReviewSchema = z.object({
  reason: z.string().trim().min(20).max(2_000),
  expectedVersion: z.number().int().positive(),
});

export const adminStatusSchema = z.object({
  status: z.enum([
    "ACCEPTED",
    "OUT_OF_SCOPE",
    "IN_PROGRESS",
    "RESOLVED",
    "CLOSED",
    "PROCESSING",
  ]),
  reason: z.string().trim().min(5).max(2_000),
  expectedVersion: z.number().int().positive(),
});

export const adminClassificationSchema = z.object({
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
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  urgency: z.enum(["ROUTINE", "PROMPT", "URGENT", "IMMEDIATE"]),
  reason: z.string().trim().min(5).max(2_000),
  expectedVersion: z.number().int().positive(),
});

export const clarificationRequestSchema = z.object({
  question: z.string().trim().min(10).max(2_000),
  expectedVersion: z.number().int().positive(),
});

export const clarificationResponseSchema = z.object({
  response: z.string().trim().min(10).max(10_000),
});

export const internalNoteSchema = z.object({
  content: z.string().trim().min(2).max(10_000),
});

export type UpdateDraftInput = z.infer<typeof updateDraftSchema>;
export type SubmitReportInput = z.infer<typeof submitReportSchema>;
