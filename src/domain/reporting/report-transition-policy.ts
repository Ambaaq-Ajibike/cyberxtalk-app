import { ApplicationError } from "@/domain/shared/application-error";
import type {
  ReportStatus,
  TransitionActor,
} from "@/domain/reporting/report-types";

interface TransitionContext {
  readonly formComplete?: boolean;
  readonly declarationsAccepted?: boolean;
  readonly processingJobClaimed?: boolean;
  readonly classificationComplete?: boolean;
  readonly reviewReasonProvided?: boolean;
  readonly resolutionProvided?: boolean;
  readonly closureProvided?: boolean;
  readonly clarificationCreated?: boolean;
  readonly clarificationAnswered?: boolean;
  readonly retryAuthorized?: boolean;
  readonly reopeningReasonProvided?: boolean;
  readonly manualOverrideAuthorized?: boolean;
}

interface TransitionRequest {
  readonly from: ReportStatus;
  readonly to: ReportStatus;
  readonly actor: TransitionActor;
  readonly context: TransitionContext;
}

type Rule = (context: TransitionContext) => boolean;

const allowedTransitions = new Map<string, Rule>([
  ["DRAFT:SUBMITTED:REPORTER", (c) => c.formComplete === true && c.declarationsAccepted === true],
  ["SUBMITTED:PROCESSING:SYSTEM", (c) => c.processingJobClaimed === true],
  ["PROCESSING:OUT_OF_SCOPE:SYSTEM", () => true],
  ["PROCESSING:PENDING_ADMIN_REVIEW:SYSTEM", () => true],
  ["PROCESSING:PROCESSING_FAILED:SYSTEM", () => true],
  ["PENDING_ADMIN_REVIEW:ACCEPTED:ADMINISTRATOR", () => true],
  ["PENDING_ADMIN_REVIEW:OUT_OF_SCOPE:ADMINISTRATOR", () => true],
  ["OUT_OF_SCOPE:ADMIN_REVIEW_REQUESTED:REPORTER", (c) => c.reviewReasonProvided === true],
  ["ADMIN_REVIEW_REQUESTED:ACCEPTED:ADMINISTRATOR", () => true],
  ["ADMIN_REVIEW_REQUESTED:OUT_OF_SCOPE:ADMINISTRATOR", () => true],
  ["ACCEPTED:IN_PROGRESS:ADMINISTRATOR", () => true],
  ["IN_PROGRESS:NEEDS_INFORMATION:ADMINISTRATOR", (c) => c.clarificationCreated === true],
  ["NEEDS_INFORMATION:IN_PROGRESS:REPORTER", (c) => c.clarificationAnswered === true],
  ["NEEDS_INFORMATION:IN_PROGRESS:SYSTEM", (c) => c.clarificationAnswered === true],
  ["IN_PROGRESS:RESOLVED:ADMINISTRATOR", (c) => c.resolutionProvided === true],
  ["RESOLVED:CLOSED:ADMINISTRATOR", (c) => c.closureProvided === true],
  ["PROCESSING_FAILED:PROCESSING:SYSTEM", (c) => c.retryAuthorized === true],
  ["PROCESSING_FAILED:PROCESSING:ADMINISTRATOR", (c) => c.retryAuthorized === true],
  ["CLOSED:IN_PROGRESS:ADMINISTRATOR", (c) => c.reopeningReasonProvided === true],
]);

export function assertReportTransition(request: TransitionRequest): void {
  if (request.from === "ARCHIVED" || request.to === "ARCHIVED") {
    if (request.actor === "ADMINISTRATOR" &&
      ((request.from === "CLOSED" && request.to === "ARCHIVED") ||
       (request.from === "ARCHIVED" && request.to === "CLOSED"))) return;
    throw new ApplicationError("INVALID_STATE_TRANSITION", "Only closed reports can be archived. Restore an archived report to Closed before making changes.");
  }
  if (request.actor === "ADMINISTRATOR" && ["SUBMITTED", "PROCESSING"].includes(request.from)) {
    throw new ApplicationError("INVALID_STATE_TRANSITION", "Wait for background processing to finish before changing this report.");
  }
  const manualAdministratorStatuses: ReadonlySet<ReportStatus> = new Set([
    "ACCEPTED",
    "OUT_OF_SCOPE",
    "IN_PROGRESS",
    "RESOLVED",
    "CLOSED",
  ]);
  if (
    request.actor === "ADMINISTRATOR" &&
    request.from !== request.to &&
    request.context.manualOverrideAuthorized === true &&
    manualAdministratorStatuses.has(request.to)
  ) {
    return;
  }
  const key = `${request.from}:${request.to}:${request.actor}`;
  const rule = allowedTransitions.get(key);

  if (!rule || !rule(request.context)) {
    throw new ApplicationError(
      "INVALID_STATE_TRANSITION",
      `A report cannot transition from ${request.from} to ${request.to}.`,
      { actor: request.actor, from: request.from, to: request.to },
    );
  }
}
