import type {
  IncidentCategory,
  ReportStatus,
  Severity,
  Urgency,
} from "@/domain/reporting/report-types";
import type { UpdateDraftInput } from "@/validation/reports";

export interface ReportSummary {
  readonly id: string;
  readonly reference: string;
  readonly status: ReportStatus;
  readonly narrativeChannel: "TEXT" | "VOICE" | null;
  readonly category: IncidentCategory | null;
  readonly severity: Severity | null;
  readonly urgency: Urgency | null;
  readonly version: number;
  readonly submittedAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly reporter?: {
    readonly name: string;
    readonly email: string;
  };
}

export interface ReportDetails extends ReportSummary {
  readonly draftText: string | null;
  readonly declaredLanguage: string;
  readonly archivedAt: string | null;
  readonly languageProcessing: {
    readonly detectedLanguage: string;
    readonly confidence: number | null;
    readonly normalizedText: string | null;
    readonly reviewRequired: boolean;
    readonly reviewReason: string | null;
  } | null;
  readonly incidentDate: {
    readonly precision: "EXACT" | "DATE_ONLY" | "APPROXIMATE" | "UNKNOWN";
    readonly occurredAtUtc: string | null;
    readonly date: string | null;
    readonly timezone: string | null;
    readonly utcOffsetMinutes: number | null;
  };
  readonly voiceRecording: {
    readonly evidenceId: string;
    readonly durationSeconds: number;
    readonly mimeType: string;
    readonly originalName: string;
  } | null;
  readonly supportingEvidence: ReadonlyArray<{
    readonly evidenceId: string;
    readonly mimeType: string;
    readonly originalName: string;
    readonly sizeBytes: number;
  }>;
  readonly latestSubmittedText: string | null;
  readonly transcript: string | null;
  readonly translation: string | null;
  readonly relevance: {
    readonly outcome: string;
    readonly confidence: number;
    readonly reporterExplanation: string | null;
  } | null;
  readonly classification: {
    readonly category: IncidentCategory;
    readonly severity: Severity;
    readonly urgency: Urgency;
    readonly summary: string;
    readonly categoryConfidence: number;
    readonly severityConfidence: number;
    readonly urgencyConfidence: number;
  } | null;
  readonly statusHistory: ReadonlyArray<{
    readonly id: string;
    readonly previousStatus: ReportStatus;
    readonly newStatus: ReportStatus;
    readonly reason: string;
    readonly actorRole: "REPORTER" | "ADMINISTRATOR" | null;
    readonly createdAt: string;
  }>;
  readonly clarifications: ReadonlyArray<{
    readonly id: string;
    readonly question: string;
    readonly status: "OPEN" | "ANSWERED" | "CLOSED";
    readonly response: string | null;
    readonly createdAt: string;
  }>;
  readonly internalNotes?: ReadonlyArray<{
    readonly id: string;
    readonly content: string;
    readonly authorName: string;
    readonly createdAt: string;
  }>;
}

export interface ReportPage {
  readonly items: ReadonlyArray<ReportSummary>;
  readonly nextCursor: string | null;
}

export interface ReporterOverview {
  readonly metrics: {
    readonly total: number;
    readonly drafts: number;
    readonly active: number;
    readonly failed: number;
    readonly resolved: number;
  };
  readonly recentReports: ReadonlyArray<ReportSummary>;
}

export interface AdminOverview {
  readonly metrics: {
    readonly totalReports: number;
    readonly pendingReview: number;
    readonly active: number;
    readonly failed: number;
    readonly resolved: number;
    readonly reporters: number;
  };
  readonly dailySubmissions: ReadonlyArray<{ readonly date: string; readonly count: number }>;
  readonly statusDistribution: ReadonlyArray<{ readonly status: ReportStatus; readonly count: number }>;
  readonly recentAuditEvents: ReadonlyArray<{
    readonly id: string;
    readonly action: string;
    readonly targetType: string;
    readonly actorName: string | null;
    readonly reportReference: string | null;
    readonly createdAt: string;
  }>;
  readonly recentReports: ReadonlyArray<ReportSummary>;
}

export interface SubmitDraftCommand {
  readonly reportId: string;
  readonly reporterId: string;
  readonly expectedVersion: number;
  readonly privacyVersion: string;
  readonly accuracyVersion: string;
  readonly correlationId: string;
}

export interface AdminTransitionCommand {
  readonly reportId: string;
  readonly administratorId: string;
  readonly expectedVersion: number;
  readonly from: ReportStatus;
  readonly to: ReportStatus;
  readonly reason: string;
  readonly correlationId: string;
}

export interface ReportStore {
  createAnonymousDraft(channel: "TEXT" | "VOICE"): Promise<{ report: ReportSummary; reporterId: string }>;
  createDraft(reporterId: string, channel: "TEXT" | "VOICE"): Promise<ReportSummary>;
  updateDraft(
    reportId: string,
    reporterId: string,
    expectedVersion: number,
    input: UpdateDraftInput,
  ): Promise<ReportSummary>;
  deleteDraft(
    reportId: string,
    reporterId: string,
    expectedVersion: number,
  ): Promise<void>;
  getOwned(reportId: string, reporterId: string): Promise<ReportDetails | null>;
  getForAdmin(reportId: string): Promise<ReportDetails | null>;
  listOwned(reporterId: string, cursor?: string, status?: ReportStatus): Promise<ReportPage>;
  getOwnedOverview(reporterId: string): Promise<ReporterOverview>;
  getAdminOverview(): Promise<AdminOverview>;
  listForAdmin(
    status?: ReportStatus,
    cursor?: string,
  ): Promise<ReportPage>;
  submitDraft(command: SubmitDraftCommand): Promise<ReportSummary>;
  createReviewRequest(input: {
    reportId: string;
    reporterId: string;
    reason: string;
    expectedVersion: number;
    correlationId: string;
  }): Promise<ReportSummary>;
  adminTransition(command: AdminTransitionCommand): Promise<ReportSummary>;
  updateClassification(input: {
    reportId: string;
    administratorId: string;
    expectedVersion: number;
    category: IncidentCategory;
    severity: Severity;
    urgency: Urgency;
    reason: string;
    correlationId: string;
  }): Promise<ReportSummary>;
  requestClarification(input: {
    reportId: string;
    administratorId: string;
    question: string;
    expectedVersion: number;
    correlationId: string;
  }): Promise<ReportSummary>;
  respondToClarification(input: {
    clarificationId: string;
    reporterId: string;
    response: string;
    correlationId: string;
  }): Promise<ReportSummary>;
  addInternalNote(input: {
    reportId: string;
    administratorId: string;
    content: string;
    correlationId: string;
  }): Promise<void>;
}
