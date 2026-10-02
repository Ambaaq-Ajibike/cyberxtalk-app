export const reportStatuses = [
  "DRAFT",
  "SUBMITTED",
  "PROCESSING",
  "PENDING_ADMIN_REVIEW",
  "OUT_OF_SCOPE",
  "ADMIN_REVIEW_REQUESTED",
  "ACCEPTED",
  "IN_PROGRESS",
  "NEEDS_INFORMATION",
  "RESOLVED",
  "CLOSED",
  "PROCESSING_FAILED",
  "CANCELLED",
  "ARCHIVED",
] as const;

export type ReportStatus = (typeof reportStatuses)[number];
export type TransitionActor = "REPORTER" | "ADMINISTRATOR" | "SYSTEM";

export const incidentCategories = [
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
] as const;

export type IncidentCategory = (typeof incidentCategories)[number];
export type Severity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type Urgency = "ROUTINE" | "PROMPT" | "URGENT" | "IMMEDIATE";
