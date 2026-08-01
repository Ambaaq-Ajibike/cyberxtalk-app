import { ApplicationError } from "@/domain/shared/application-error";
import { assertReportTransition } from "@/domain/reporting/report-transition-policy";
import type { AuthenticatedPrincipal } from "@/domain/identity/principal";
import type { ReportStatus } from "@/domain/reporting/report-types";
import type {
  AdminTransitionCommand,
  AdminOverview,
  ReportDetails,
  ReportPage,
  ReporterOverview,
  ReportStore,
  ReportSummary,
} from "@/application/ports/report-store";
import type {
  AnonymousReportInput,
  SubmitReportInput,
  UpdateDraftInput,
} from "@/validation/reports";

export class ReportUseCases {
  constructor(private readonly store: ReportStore) {}

  submitAnonymous(
    input: AnonymousReportInput,
    correlationId: string,
  ): Promise<ReportSummary> {
    assertReportTransition({
      from: "DRAFT",
      to: "SUBMITTED",
      actor: "REPORTER",
      context: { formComplete: true, declarationsAccepted: true },
    });
    return this.store.submitAnonymous({ ...input, correlationId });
  }

  createDraft(
    principal: AuthenticatedPrincipal,
    channel: "TEXT" | "VOICE",
  ): Promise<ReportSummary> {
    assertReporter(principal);
    return this.store.createDraft(principal.userId, channel);
  }

  updateDraft(
    principal: AuthenticatedPrincipal,
    reportId: string,
    expectedVersion: number,
    input: UpdateDraftInput,
  ): Promise<ReportSummary> {
    assertReporter(principal);
    return this.store.updateDraft(
      reportId,
      principal.userId,
      expectedVersion,
      input,
    );
  }

  deleteDraft(
    principal: AuthenticatedPrincipal,
    reportId: string,
    expectedVersion: number,
  ): Promise<void> {
    assertReporter(principal);
    return this.store.deleteDraft(
      reportId,
      principal.userId,
      expectedVersion,
    );
  }

  async submit(
    principal: AuthenticatedPrincipal,
    reportId: string,
    input: SubmitReportInput,
    correlationId: string,
  ): Promise<ReportSummary> {
    assertReporter(principal);
    assertReportTransition({
      from: "DRAFT",
      to: "SUBMITTED",
      actor: "REPORTER",
      context: { formComplete: true, declarationsAccepted: true },
    });

    return this.store.submitDraft({
      reportId,
      reporterId: principal.userId,
      expectedVersion: input.expectedVersion,
      privacyVersion: input.privacyVersion,
      accuracyVersion: input.accuracyVersion,
      correlationId,
    });
  }

  async get(
    principal: AuthenticatedPrincipal,
    reportId: string,
  ): Promise<ReportDetails> {
    const report =
      principal.role === "ADMINISTRATOR"
        ? await this.store.getForAdmin(reportId)
        : await this.store.getOwned(reportId, principal.userId);

    if (!report) {
      throw new ApplicationError("RESOURCE_NOT_FOUND", "Report not found.");
    }
    return report;
  }

  list(
    principal: AuthenticatedPrincipal,
    input: { status?: ReportStatus; cursor?: string },
  ): Promise<ReportPage> {
    if (principal.role === "ADMINISTRATOR") {
      return this.store.listForAdmin(input.status, input.cursor);
    }
    return this.store.listOwned(principal.userId, input.cursor);
  }

  overview(principal: AuthenticatedPrincipal): Promise<ReporterOverview> {
    assertReporter(principal);
    return this.store.getOwnedOverview(principal.userId);
  }

  adminOverview(principal: AuthenticatedPrincipal): Promise<AdminOverview> {
    assertAdministrator(principal);
    return this.store.getAdminOverview();
  }

  async requestReview(
    principal: AuthenticatedPrincipal,
    input: {
      reportId: string;
      reason: string;
      expectedVersion: number;
      correlationId: string;
    },
  ): Promise<ReportSummary> {
    assertReporter(principal);
    assertReportTransition({
      from: "OUT_OF_SCOPE",
      to: "ADMIN_REVIEW_REQUESTED",
      actor: "REPORTER",
      context: { reviewReasonProvided: input.reason.trim().length > 0 },
    });
    return this.store.createReviewRequest({
      ...input,
      reporterId: principal.userId,
    });
  }

  adminTransition(
    principal: AuthenticatedPrincipal,
    command: Omit<AdminTransitionCommand, "administratorId">,
  ): Promise<ReportSummary> {
    assertAdministrator(principal);
    assertReportTransition({
      from: command.from,
      to: command.to,
      actor: "ADMINISTRATOR",
      context: {
        resolutionProvided: command.to === "RESOLVED",
        closureProvided: command.to === "CLOSED",
        retryAuthorized: command.to === "PROCESSING",
        reopeningReasonProvided:
          command.from === "CLOSED" && command.to === "IN_PROGRESS",
        manualOverrideAuthorized: command.to !== "PROCESSING",
      },
    });
    return this.store.adminTransition({
      ...command,
      administratorId: principal.userId,
    });
  }

  updateClassification(
    principal: AuthenticatedPrincipal,
    input: Parameters<ReportStore["updateClassification"]>[0],
  ): Promise<ReportSummary> {
    assertAdministrator(principal);
    return this.store.updateClassification({
      ...input,
      administratorId: principal.userId,
    });
  }

  requestClarification(
    principal: AuthenticatedPrincipal,
    input: {
      reportId: string;
      question: string;
      expectedVersion: number;
      correlationId: string;
    },
  ): Promise<ReportSummary> {
    assertAdministrator(principal);
    assertReportTransition({
      from: "IN_PROGRESS",
      to: "NEEDS_INFORMATION",
      actor: "ADMINISTRATOR",
      context: { clarificationCreated: input.question.trim().length > 0 },
    });
    return this.store.requestClarification({
      ...input,
      administratorId: principal.userId,
    });
  }

  respondToClarification(
    principal: AuthenticatedPrincipal,
    input: {
      clarificationId: string;
      response: string;
      correlationId: string;
    },
  ): Promise<ReportSummary> {
    assertReporter(principal);
    assertReportTransition({
      from: "NEEDS_INFORMATION",
      to: "IN_PROGRESS",
      actor: "REPORTER",
      context: { clarificationAnswered: input.response.trim().length > 0 },
    });
    return this.store.respondToClarification({
      ...input,
      reporterId: principal.userId,
    });
  }

  addInternalNote(
    principal: AuthenticatedPrincipal,
    input: {
      reportId: string;
      content: string;
      correlationId: string;
    },
  ): Promise<void> {
    assertAdministrator(principal);
    return this.store.addInternalNote({
      ...input,
      administratorId: principal.userId,
    });
  }
}

function assertReporter(principal: AuthenticatedPrincipal): void {
  if (principal.role !== "REPORTER") {
    throw new ApplicationError("FORBIDDEN", "Reporter access is required.");
  }
  if (!principal.emailVerified) {
    throw new ApplicationError(
      "EMAIL_NOT_VERIFIED",
      "Verify your email before submitting a report.",
    );
  }
}

function assertAdministrator(principal: AuthenticatedPrincipal): void {
  if (principal.role !== "ADMINISTRATOR") {
    throw new ApplicationError("FORBIDDEN", "Administrator access is required.");
  }
}
