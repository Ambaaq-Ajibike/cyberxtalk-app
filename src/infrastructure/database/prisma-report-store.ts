import "server-only";
import { randomBytes } from "node:crypto";
import type {
  AdminTransitionCommand,
  AdminOverview,
  ReportDetails,
  ReportPage,
  ReporterOverview,
  ReportStore,
  ReportSummary,
  SubmitDraftCommand,
} from "@/application/ports/report-store";
import type {
  IncidentCategory,
  ReportStatus,
  Severity,
  Urgency,
} from "@/domain/reporting/report-types";
import { ApplicationError } from "@/domain/shared/application-error";
import { prisma } from "@/infrastructure/database/prisma";
import type { UpdateDraftInput } from "@/validation/reports";
import type { AnonymousReportInput } from "@/validation/reports";

const PAGE_SIZE = 20;

export class PrismaReportStore implements ReportStore {
  async submitAnonymous(
    input: AnonymousReportInput & { correlationId: string },
  ): Promise<ReportSummary> {
    const now = new Date();
    const anonymousId = crypto.randomUUID();
    const reportId = crypto.randomUUID();
    const processingRunId = crypto.randomUUID();
    const reference = createReportReference();

    await prisma.$transaction(async (transaction) => {
      await transaction.user.create({
        data: {
          id: anonymousId,
          name: "Anonymous reporter",
          email: `anonymous+${anonymousId}@anonymous.cyberxtalk.invalid`,
          passwordHash: randomBytes(48).toString("hex"),
          role: "REPORTER",
          isAnonymous: true,
          disabledAt: now,
        },
      });
      await transaction.report.create({
        data: {
          id: reportId,
          reporterId: anonymousId,
          reference,
          status: "SUBMITTED",
          narrativeChannel: "TEXT",
          draftText: input.text,
          incidentOccurredAtUtc: input.incidentDate?.occurredAtUtc
            ? new Date(input.incidentDate.occurredAtUtc)
            : null,
          incidentDate: input.incidentDate?.date ?? null,
          incidentTimezone: input.incidentDate?.timezone ?? null,
          incidentUtcOffset: input.incidentDate?.utcOffsetMinutes ?? null,
          incidentDatePrecision: input.incidentDate?.precision ?? "UNKNOWN",
          privacyAcceptedAt: now,
          privacyVersion: "2026-07-30",
          accuracyAcceptedAt: now,
          accuracyVersion: "2026-07-30",
          submittedAt: now,
        },
      });
      await transaction.reportVersion.create({
        data: {
          reportId,
          version: 1,
          type: "SUBMISSION",
          originalText: input.text,
          structuredSnapshot: {
            narrativeChannel: "TEXT",
            incidentDate: input.incidentDate ?? null,
            anonymous: true,
          },
          declarationSnapshot: {
            privacyVersion: "2026-07-30",
            accuracyVersion: "2026-07-30",
          },
          createdById: anonymousId,
        },
      });
      await transaction.statusHistory.create({
        data: {
          reportId,
          actorId: anonymousId,
          previousStatus: "DRAFT",
          newStatus: "SUBMITTED",
          reason: "Anonymous reporter completed and submitted the incident report.",
          correlationId: input.correlationId,
        },
      });
      await transaction.auditEvent.create({
        data: {
          actorId: null,
          reportId,
          action: "ANONYMOUS_REPORT_SUBMITTED",
          targetType: "REPORT",
          targetId: reportId,
          correlationId: input.correlationId,
        },
      });
      await transaction.processingRun.create({
        data: { id: processingRunId, reportId, correlationId: input.correlationId },
      });
      await transaction.$executeRaw`
        SELECT graphile_worker.add_job(
          'process_submitted_report',
          json_build_object(
            'reportId', ${reportId}::text,
            'processingRunId', ${processingRunId}::text,
            'schemaVersion', 1
          ),
          max_attempts := 5
        )
      `;
    });

    return this.requireSummary(reportId);
  }
  async createDraft(
    reporterId: string,
    channel: "TEXT" | "VOICE",
  ): Promise<ReportSummary> {
    const record = await prisma.report.create({
      data: {
        reporterId,
        reference: createReportReference(),
        narrativeChannel: channel,
      },
    });
    return toSummary(record);
  }

  async updateDraft(
    reportId: string,
    reporterId: string,
    expectedVersion: number,
    input: UpdateDraftInput,
  ): Promise<ReportSummary> {
    const result = await prisma.report.updateMany({
      where: {
        id: reportId,
        reporterId,
        status: "DRAFT",
        version: expectedVersion,
      },
      data: {
        narrativeChannel: input.narrativeChannel,
        draftText:
          input.narrativeChannel === "TEXT"
            ? (input.text?.trim() ?? null)
            : null,
        incidentOccurredAtUtc: input.incidentDate?.occurredAtUtc
          ? new Date(input.incidentDate.occurredAtUtc)
          : null,
        incidentDate: input.incidentDate?.date ?? null,
        incidentTimezone: input.incidentDate?.timezone ?? null,
        incidentUtcOffset: input.incidentDate?.utcOffsetMinutes ?? null,
        incidentDatePrecision: input.incidentDate?.precision ?? "UNKNOWN",
        version: { increment: 1 },
      },
    });

    if (result.count !== 1) throwConflict();
    return this.requireSummary(reportId);
  }

  async deleteDraft(
    reportId: string,
    reporterId: string,
    expectedVersion: number,
  ): Promise<void> {
    await prisma.$transaction(async (transaction) => {
      const report = await transaction.report.findFirst({
        where: {
          id: reportId,
          reporterId,
          status: "DRAFT",
          version: expectedVersion,
        },
        include: {
          evidence: {
            where: { cloudinaryPublicId: { not: null } },
            select: {
              cloudinaryPublicId: true,
              cloudinaryResourceType: true,
            },
          },
        },
      });
      if (!report) throwConflict();

      const assets = report.evidence.flatMap((item) =>
        item.cloudinaryPublicId
          ? [
              {
                publicId: item.cloudinaryPublicId,
                resourceType: item.cloudinaryResourceType ?? "raw",
              },
            ]
          : [],
      );
      if (assets.length > 0) {
        await transaction.$executeRaw`
          SELECT graphile_worker.add_job(
            'delete_cloudinary_assets',
            json_build_object(
              'assets', ${JSON.stringify(assets)}::jsonb,
              'schemaVersion', 1
            ),
            max_attempts := 5
          )
        `;
      }
      await transaction.report.delete({ where: { id: report.id } });
    });
  }

  async getOwned(
    reportId: string,
    reporterId: string,
  ): Promise<ReportDetails | null> {
    const record = await prisma.report.findFirst({
      where: { id: reportId, reporterId },
      ...reporterDetailsInclude,
    });
    return record ? toDetails(record) : null;
  }

  async getForAdmin(reportId: string): Promise<ReportDetails | null> {
    const record = await prisma.report.findUnique({
      where: { id: reportId },
      ...adminDetailsInclude,
    });
    return record ? toDetails(record) : null;
  }

  async listOwned(reporterId: string, cursor?: string): Promise<ReportPage> {
    const records = await prisma.report.findMany({
      where: { reporterId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: PAGE_SIZE + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    return toPage(records);
  }

  async getOwnedOverview(reporterId: string): Promise<ReporterOverview> {
    const activeStatuses: ReportStatus[] = [
      "SUBMITTED",
      "PROCESSING",
      "PENDING_ADMIN_REVIEW",
      "ADMIN_REVIEW_REQUESTED",
      "ACCEPTED",
      "IN_PROGRESS",
      "NEEDS_INFORMATION",
    ];
    const [total, drafts, active, failed, resolved, recentReports] =
      await prisma.$transaction([
      prisma.report.count({ where: { reporterId } }),
      prisma.report.count({ where: { reporterId, status: "DRAFT" } }),
      prisma.report.count({
        where: { reporterId, status: { in: activeStatuses } },
      }),
      prisma.report.count({
        where: { reporterId, status: "PROCESSING_FAILED" },
      }),
      prisma.report.count({
        where: { reporterId, status: { in: ["RESOLVED", "CLOSED"] } },
      }),
      prisma.report.findMany({
        where: { reporterId },
        orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
        take: 5,
      }),
    ]);

    return {
      metrics: {
        total,
        drafts,
        active,
        failed,
        resolved,
      },
      recentReports: recentReports.map(toSummary),
    };
  }

  async getAdminOverview(): Promise<AdminOverview> {
    const since = new Date();
    since.setUTCHours(0, 0, 0, 0);
    since.setUTCDate(since.getUTCDate() - 13);
    const [
      totalReports,
      pendingReview,
      active,
      failed,
      resolved,
      reporters,
      submittedReports,
      statusRows,
      recentAuditEvents,
      recentReports,
    ] = await prisma.$transaction([
      prisma.report.count(),
      prisma.report.count({ where: { status: "PENDING_ADMIN_REVIEW" } }),
      prisma.report.count({ where: { status: { in: ["ACCEPTED", "IN_PROGRESS", "NEEDS_INFORMATION"] } } }),
      prisma.report.count({ where: { status: "PROCESSING_FAILED" } }),
      prisma.report.count({ where: { status: { in: ["RESOLVED", "CLOSED"] } } }),
      prisma.user.count({ where: { role: "REPORTER", isAnonymous: false } }),
      prisma.report.findMany({ where: { submittedAt: { gte: since } }, select: { submittedAt: true } }),
      prisma.report.findMany({ select: { status: true } }),
      prisma.auditEvent.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
        include: {
          actor: { select: { name: true } },
          report: { select: { reference: true } },
        },
      }),
      prisma.report.findMany({
        include: { reporter: { select: { name: true, email: true, isAnonymous: true } } },
        orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
        take: 5,
      }),
    ]);

    const dailyCounts = new Map<string, number>();
    for (let offset = 0; offset < 14; offset += 1) {
      const date = new Date(since);
      date.setUTCDate(since.getUTCDate() + offset);
      dailyCounts.set(date.toISOString().slice(0, 10), 0);
    }
    for (const report of submittedReports) {
      if (!report.submittedAt) continue;
      const key = report.submittedAt.toISOString().slice(0, 10);
      dailyCounts.set(key, (dailyCounts.get(key) ?? 0) + 1);
    }
    const statusCounts = new Map<ReportStatus, number>();
    for (const report of statusRows) {
      const status = report.status as ReportStatus;
      statusCounts.set(status, (statusCounts.get(status) ?? 0) + 1);
    }

    return {
      metrics: { totalReports, pendingReview, active, failed, resolved, reporters },
      dailySubmissions: [...dailyCounts].map(([date, count]) => ({ date, count })),
      statusDistribution: [...statusCounts].map(([status, count]) => ({ status, count })),
      recentAuditEvents: recentAuditEvents.map((event) => ({
        id: event.id,
        action: event.action,
        targetType: event.targetType,
        actorName: event.actor?.name ?? null,
        reportReference: event.report?.reference ?? null,
        createdAt: event.createdAt.toISOString(),
      })),
      recentReports: recentReports.map(toSummary),
    };
  }

  async listForAdmin(
    status?: ReportStatus,
    cursor?: string,
  ): Promise<ReportPage> {
    const records = await prisma.report.findMany({
      ...(status ? { where: { status } } : {}),
      include: { reporter: { select: { name: true, email: true, isAnonymous: true } } },
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      take: PAGE_SIZE + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    return toPage(records);
  }

  async submitDraft(command: SubmitDraftCommand): Promise<ReportSummary> {
    const now = new Date();
    await prisma.$transaction(async (transaction) => {
      const report = await transaction.report.findFirst({
        where: {
          id: command.reportId,
          reporterId: command.reporterId,
          status: "DRAFT",
          version: command.expectedVersion,
        },
        include: { evidence: true },
      });

      if (!report) throwConflict();
      assertComplete(report);

      const nextVersion = 1;
      const processingRunId = crypto.randomUUID();
      await transaction.reportVersion.create({
        data: {
          reportId: report.id,
          version: nextVersion,
          type: "SUBMISSION",
          originalText: report.draftText,
          structuredSnapshot: {
            narrativeChannel: report.narrativeChannel,
            incidentOccurredAtUtc: report.incidentOccurredAtUtc?.toISOString(),
            incidentDate: report.incidentDate,
            incidentTimezone: report.incidentTimezone,
            incidentDatePrecision: report.incidentDatePrecision,
          },
          declarationSnapshot: {
            privacyVersion: command.privacyVersion,
            accuracyVersion: command.accuracyVersion,
          },
          createdById: command.reporterId,
        },
      });

      const updated = await transaction.report.updateMany({
        where: {
          id: report.id,
          version: command.expectedVersion,
          status: "DRAFT",
        },
        data: {
          status: "SUBMITTED",
          privacyAcceptedAt: now,
          privacyVersion: command.privacyVersion,
          accuracyAcceptedAt: now,
          accuracyVersion: command.accuracyVersion,
          submittedAt: now,
          version: { increment: 1 },
        },
      });
      if (updated.count !== 1) throwConflict();

      await transaction.statusHistory.create({
        data: {
          reportId: report.id,
          actorId: command.reporterId,
          previousStatus: "DRAFT",
          newStatus: "SUBMITTED",
          reason: "Reporter completed and submitted the incident report.",
          correlationId: command.correlationId,
        },
      });
      await transaction.auditEvent.create({
        data: {
          actorId: command.reporterId,
          reportId: report.id,
          action: "REPORT_SUBMITTED",
          targetType: "REPORT",
          targetId: report.id,
          correlationId: command.correlationId,
        },
      });
      await transaction.processingRun.create({
        data: {
          id: processingRunId,
          reportId: report.id,
          correlationId: command.correlationId,
        },
      });
      await transaction.$executeRaw`
        SELECT graphile_worker.add_job(
          'process_submitted_report',
          json_build_object(
            'reportId', ${report.id}::text,
            'processingRunId', ${processingRunId}::text,
            'schemaVersion', 1
          ),
          max_attempts := 5
        )
      `;
    });

    return this.requireSummary(command.reportId);
  }

  async createReviewRequest(input: {
    reportId: string;
    reporterId: string;
    reason: string;
    expectedVersion: number;
    correlationId: string;
  }): Promise<ReportSummary> {
    await prisma.$transaction(async (transaction) => {
      const updated = await transaction.report.updateMany({
        where: {
          id: input.reportId,
          reporterId: input.reporterId,
          status: "OUT_OF_SCOPE",
          version: input.expectedVersion,
        },
        data: {
          status: "ADMIN_REVIEW_REQUESTED",
          version: { increment: 1 },
        },
      });
      if (updated.count !== 1) throwConflict();
      await transaction.reviewRequest.create({
        data: {
          reportId: input.reportId,
          requesterId: input.reporterId,
          reason: input.reason,
        },
      });
      await createTransitionRecords(transaction, {
        reportId: input.reportId,
        actorId: input.reporterId,
        from: "OUT_OF_SCOPE",
        to: "ADMIN_REVIEW_REQUESTED",
        reason: input.reason,
        correlationId: input.correlationId,
      });
    });
    return this.requireSummary(input.reportId);
  }

  async adminTransition(command: AdminTransitionCommand): Promise<ReportSummary> {
    await prisma.$transaction(async (transaction) => {
      const updated = await transaction.report.updateMany({
        where: {
          id: command.reportId,
          status: command.from,
          version: command.expectedVersion,
        },
        data: {
          status: command.to,
          version: { increment: 1 },
          ...(command.to === "RESOLVED" ? { resolvedAt: new Date() } : {}),
          ...(command.to === "CLOSED" ? { closedAt: new Date() } : {}),
          ...(!["RESOLVED", "CLOSED"].includes(command.to) ? { resolvedAt: null } : {}),
          ...(command.to !== "CLOSED" ? { closedAt: null } : {}),
        },
      });
      if (updated.count !== 1) throwConflict();
      await createTransitionRecords(transaction, {
        reportId: command.reportId,
        actorId: command.administratorId,
        from: command.from,
        to: command.to,
        reason: command.reason,
        correlationId: command.correlationId,
      });
      if (command.from === "PROCESSING_FAILED" && command.to === "PROCESSING") {
        const processingRunId = crypto.randomUUID();
        await transaction.processingRun.create({
          data: {
            id: processingRunId,
            reportId: command.reportId,
            correlationId: command.correlationId,
          },
        });
        await transaction.$executeRaw`
          SELECT graphile_worker.add_job(
            'process_submitted_report',
            json_build_object(
              'reportId', ${command.reportId}::text,
              'processingRunId', ${processingRunId}::text,
              'schemaVersion', 1
            ),
            max_attempts := 5
          )
        `;
      }
    });
    return this.requireSummary(command.reportId);
  }

  async updateClassification(input: {
    reportId: string;
    administratorId: string;
    expectedVersion: number;
    category: IncidentCategory;
    severity: Severity;
    urgency: Urgency;
    reason: string;
    correlationId: string;
  }): Promise<ReportSummary> {
    const result = await prisma.report.updateMany({
      where: { id: input.reportId, version: input.expectedVersion },
      data: {
        approvedCategory: input.category,
        approvedSeverity: input.severity,
        approvedUrgency: input.urgency,
        version: { increment: 1 },
      },
    });
    if (result.count !== 1) throwConflict();
    await prisma.auditEvent.create({
      data: {
        actorId: input.administratorId,
        reportId: input.reportId,
        action: "CLASSIFICATION_UPDATED",
        targetType: "REPORT",
        targetId: input.reportId,
        reason: input.reason,
        correlationId: input.correlationId,
        metadata: {
          category: input.category,
          severity: input.severity,
          urgency: input.urgency,
        },
      },
    });
    return this.requireSummary(input.reportId);
  }

  async requestClarification(input: {
    reportId: string;
    administratorId: string;
    question: string;
    expectedVersion: number;
    correlationId: string;
  }): Promise<ReportSummary> {
    await prisma.$transaction(async (transaction) => {
      const report = await transaction.report.findFirst({
        where: {
          id: input.reportId,
          status: "IN_PROGRESS",
          version: input.expectedVersion,
        },
        select: { reporterId: true },
      });
      if (!report) throwConflict();

      const clarification = await transaction.clarificationRequest.create({
        data: {
          reportId: input.reportId,
          requestedById: input.administratorId,
          question: input.question,
        },
      });
      await transaction.report.update({
        where: { id: input.reportId },
        data: { status: "NEEDS_INFORMATION", version: { increment: 1 } },
      });
      await createTransitionRecords(transaction, {
        reportId: input.reportId,
        actorId: input.administratorId,
        from: "IN_PROGRESS",
        to: "NEEDS_INFORMATION",
        reason: "The administrator requested additional information.",
        correlationId: input.correlationId,
      });
      const notification = await transaction.notification.create({
        data: {
          reportId: input.reportId,
          userId: report.reporterId,
          templateKey: "REPORT_CLARIFICATION_REQUESTED",
          templateVersion: "1",
        },
      });
      await transaction.$executeRaw`
        SELECT graphile_worker.add_job(
          'send_notification',
          json_build_object(
            'notificationId', ${notification.id}::text,
            'schemaVersion', 1
          ),
          max_attempts := 5
        )
      `;
      await transaction.auditEvent.create({
        data: {
          actorId: input.administratorId,
          reportId: input.reportId,
          action: "CLARIFICATION_REQUESTED",
          targetType: "CLARIFICATION_REQUEST",
          targetId: clarification.id,
          correlationId: input.correlationId,
        },
      });
    });
    return this.requireSummary(input.reportId);
  }

  async respondToClarification(input: {
    clarificationId: string;
    reporterId: string;
    response: string;
    correlationId: string;
  }): Promise<ReportSummary> {
    let reportId = "";
    await prisma.$transaction(async (transaction) => {
      const clarification = await transaction.clarificationRequest.findFirst({
        where: {
          id: input.clarificationId,
          status: "OPEN",
          report: {
            reporterId: input.reporterId,
            status: "NEEDS_INFORMATION",
          },
        },
        select: { reportId: true },
      });
      if (!clarification) throwConflict();
      reportId = clarification.reportId;

      await transaction.clarificationResponse.create({
        data: {
          clarificationRequestId: input.clarificationId,
          responderId: input.reporterId,
          response: input.response,
        },
      });
      await transaction.clarificationRequest.update({
        where: { id: input.clarificationId },
        data: { status: "ANSWERED", answeredAt: new Date() },
      });
      await transaction.report.update({
        where: { id: reportId },
        data: { status: "IN_PROGRESS", version: { increment: 1 } },
      });
      await createTransitionRecords(transaction, {
        reportId,
        actorId: input.reporterId,
        from: "NEEDS_INFORMATION",
        to: "IN_PROGRESS",
        reason: "The reporter supplied the requested information.",
        correlationId: input.correlationId,
      });
      await transaction.auditEvent.create({
        data: {
          actorId: input.reporterId,
          reportId,
          action: "CLARIFICATION_ANSWERED",
          targetType: "CLARIFICATION_REQUEST",
          targetId: input.clarificationId,
          correlationId: input.correlationId,
        },
      });
    });
    return this.requireSummary(reportId);
  }

  async addInternalNote(input: {
    reportId: string;
    administratorId: string;
    content: string;
    correlationId: string;
  }): Promise<void> {
    await prisma.$transaction(async (transaction) => {
      const report = await transaction.report.findUnique({
        where: { id: input.reportId },
        select: { id: true },
      });
      if (!report) {
        throw new ApplicationError("RESOURCE_NOT_FOUND", "Report not found.");
      }
      const note = await transaction.internalNote.create({
        data: {
          reportId: input.reportId,
          authorId: input.administratorId,
          content: input.content,
        },
      });
      await transaction.auditEvent.create({
        data: {
          actorId: input.administratorId,
          reportId: input.reportId,
          action: "INTERNAL_NOTE_ADDED",
          targetType: "INTERNAL_NOTE",
          targetId: note.id,
          correlationId: input.correlationId,
        },
      });
    });
  }

  private async requireSummary(reportId: string): Promise<ReportSummary> {
    const record = await prisma.report.findUnique({ where: { id: reportId } });
    if (!record) {
      throw new ApplicationError("RESOURCE_NOT_FOUND", "Report not found.");
    }
    return toSummary(record);
  }
}

const sharedDetailsInclude = {
  reporter: { select: { name: true, email: true, isAnonymous: true } },
  versions: { orderBy: { version: "desc" as const }, take: 1 },
  processingRuns: {
    orderBy: { createdAt: "desc" as const },
    take: 1,
    include: {
      transcripts: { orderBy: { createdAt: "desc" as const }, take: 1 },
      translations: { orderBy: { createdAt: "desc" as const }, take: 1 },
    },
  },
  relevanceAssessments: {
    orderBy: { createdAt: "desc" as const },
    take: 1,
  },
  classifications: {
    orderBy: { createdAt: "desc" as const },
    take: 1,
  },
  statusHistory: {
    orderBy: { createdAt: "asc" as const },
    include: { actor: { select: { role: true } } },
  },
  evidence: {
    where: {
      kind: { in: ["VOICE_NARRATIVE", "SUPPORTING_EVIDENCE"] as string[] },
      status: "AVAILABLE" as const,
      deletedAt: null,
    },
    orderBy: { createdAt: "desc" as const },
    select: {
      id: true,
      durationSeconds: true,
      mimeType: true,
      originalName: true,
      kind: true,
      sizeBytes: true,
    },
  },
  clarifications: {
    orderBy: { createdAt: "asc" as const },
    include: { response: true },
  },
} as const;

const reporterDetailsInclude = {
  include: {
    ...sharedDetailsInclude,
  },
} as const;

const adminDetailsInclude = {
  include: {
    ...sharedDetailsInclude,
    internalNotes: {
      orderBy: { createdAt: "asc" as const },
      include: { author: { select: { name: true } } },
    },
  },
} as const;

function assertComplete(report: {
  narrativeChannel: "TEXT" | "VOICE" | null;
  draftText: string | null;
  evidence: ReadonlyArray<{ kind: string; status: string; durationSeconds: number | null }>;
}): void {
  if (report.narrativeChannel === "TEXT") {
    const length = report.draftText?.trim().length ?? 0;
    if (length < 30 || length > 10_000) {
      throw new ApplicationError(
        "VALIDATION_FAILED",
        "Provide between 30 and 10,000 characters describing the incident.",
      );
    }
    return;
  }

  const voice = report.evidence.find(
    (item) => item.kind === "VOICE_NARRATIVE" && item.status === "AVAILABLE",
  );
  if (!voice || !voice.durationSeconds) {
    throw new ApplicationError(
      "VALIDATION_FAILED",
      "Record or upload a valid voice report before submitting.",
    );
  }
  if (voice.durationSeconds < 3 || voice.durationSeconds > 300) {
    throw new ApplicationError(
      "VALIDATION_FAILED",
      "Voice reports must be between 3 seconds and 5 minutes.",
    );
  }
}

function createReportReference(): string {
  const year = new Date().getUTCFullYear();
  const suffix = randomBytes(5).toString("base64url").toUpperCase().slice(0, 8);
  return `CXT-${year}-${suffix}`;
}

function throwConflict(): never {
  throw new ApplicationError(
    "CONCURRENCY_CONFLICT",
    "This report changed since it was opened. Refresh and try again.",
  );
}

function toSummary(record: {
  id: string;
  reference: string;
  status: string;
  narrativeChannel: string | null;
  approvedCategory: string | null;
  approvedSeverity: string | null;
  approvedUrgency: string | null;
  version: number;
  submittedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  reporter?: { name: string; email: string; isAnonymous: boolean };
}): ReportSummary {
  return {
    id: record.id,
    reference: record.reference,
    status: record.status as ReportStatus,
    narrativeChannel: record.narrativeChannel as "TEXT" | "VOICE" | null,
    category: record.approvedCategory as IncidentCategory | null,
    severity: record.approvedSeverity as Severity | null,
    urgency: record.approvedUrgency as Urgency | null,
    version: record.version,
    submittedAt: record.submittedAt?.toISOString() ?? null,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    ...(record.reporter
      ? {
          reporter: record.reporter.isAnonymous
            ? { name: "Anonymous reporter", email: "Not provided (anonymous)" }
            : { name: record.reporter.name, email: record.reporter.email },
        }
      : {}),
  };
}

function toPage(
  records: ReadonlyArray<Parameters<typeof toSummary>[0]>,
): ReportPage {
  const hasMore = records.length > PAGE_SIZE;
  const items = hasMore ? records.slice(0, PAGE_SIZE) : records;
  return {
    items: items.map(toSummary),
    nextCursor: hasMore ? items.at(-1)?.id ?? null : null,
  };
}

function toDetails(record: Parameters<typeof toSummary>[0] & {
  draftText: string | null;
  incidentOccurredAtUtc: Date | null;
  incidentDate: string | null;
  incidentTimezone: string | null;
  incidentUtcOffset: number | null;
  incidentDatePrecision: string;
  evidence: ReadonlyArray<{
    id: string;
    kind: string;
    durationSeconds: number | null;
    mimeType: string;
    originalName: string;
    sizeBytes: number;
  }>;
  versions: ReadonlyArray<{ originalText: string | null }>;
  processingRuns: ReadonlyArray<{
    transcripts: ReadonlyArray<{ text: string }>;
    translations: ReadonlyArray<{ text: string }>;
  }>;
  relevanceAssessments: ReadonlyArray<{
    outcome: string;
    confidence: { toNumber(): number };
    reporterExplanation: string | null;
  }>;
  classifications: ReadonlyArray<{
    category: string;
    categoryConfidence: { toNumber(): number };
    severity: string;
    severityConfidence: { toNumber(): number };
    urgency: string;
    urgencyConfidence: { toNumber(): number };
    summary: string;
  }>;
  statusHistory: ReadonlyArray<{
    id: string;
    previousStatus: string;
    newStatus: string;
    reason: string;
    actor: { role: string } | null;
    createdAt: Date;
  }>;
  clarifications: ReadonlyArray<{
    id: string;
    question: string;
    status: string;
    createdAt: Date;
    response: { response: string } | null;
  }>;
  internalNotes?: ReadonlyArray<{
    id: string;
    content: string;
    createdAt: Date;
    author: { name: string };
  }>;
}): ReportDetails {
  const processingRun = record.processingRuns[0];
  const relevance = record.relevanceAssessments[0];
  const classification = record.classifications[0];
  const voiceEvidence = record.evidence.find(
    (item) => item.kind === "VOICE_NARRATIVE",
  );
  return {
    ...toSummary(record),
    draftText: record.draftText,
    incidentDate: {
      precision: record.incidentDatePrecision as
        | "EXACT"
        | "DATE_ONLY"
        | "APPROXIMATE"
        | "UNKNOWN",
      occurredAtUtc: record.incidentOccurredAtUtc?.toISOString() ?? null,
      date: record.incidentDate,
      timezone: record.incidentTimezone,
      utcOffsetMinutes: record.incidentUtcOffset,
    },
    voiceRecording:
      voiceEvidence?.durationSeconds !== null &&
      voiceEvidence?.durationSeconds !== undefined
        ? {
            evidenceId: voiceEvidence.id,
            durationSeconds: voiceEvidence.durationSeconds,
            mimeType: voiceEvidence.mimeType,
            originalName: voiceEvidence.originalName,
          }
        : null,
    supportingEvidence: record.evidence
      .filter((item) => item.kind === "SUPPORTING_EVIDENCE")
      .map((item) => ({
        evidenceId: item.id,
        mimeType: item.mimeType,
        originalName: item.originalName,
        sizeBytes: item.sizeBytes,
      })),
    latestSubmittedText: record.versions[0]?.originalText ?? null,
    transcript: processingRun?.transcripts[0]?.text ?? null,
    translation: processingRun?.translations[0]?.text ?? null,
    relevance: relevance
      ? {
          outcome: relevance.outcome,
          confidence: relevance.confidence.toNumber(),
          reporterExplanation: relevance.reporterExplanation,
        }
      : null,
    classification: classification
      ? {
          category: classification.category as IncidentCategory,
          severity: classification.severity as Severity,
          urgency: classification.urgency as Urgency,
          summary: classification.summary,
          categoryConfidence: classification.categoryConfidence.toNumber(),
          severityConfidence: classification.severityConfidence.toNumber(),
          urgencyConfidence: classification.urgencyConfidence.toNumber(),
        }
      : null,
    statusHistory: record.statusHistory.map((item) => ({
      id: item.id,
      previousStatus: item.previousStatus as ReportStatus,
      newStatus: item.newStatus as ReportStatus,
      reason: item.reason,
      actorRole: item.actor?.role === "ADMINISTRATOR"
        ? "ADMINISTRATOR"
        : item.actor?.role === "REPORTER"
          ? "REPORTER"
          : null,
      createdAt: item.createdAt.toISOString(),
    })),
    clarifications: record.clarifications.map((item) => ({
      id: item.id,
      question: item.question,
      status: item.status as "OPEN" | "ANSWERED" | "CLOSED",
      response: item.response?.response ?? null,
      createdAt: item.createdAt.toISOString(),
    })),
    ...(record.internalNotes
      ? {
          internalNotes: record.internalNotes.map((item) => ({
            id: item.id,
            content: item.content,
            authorName: item.author.name,
            createdAt: item.createdAt.toISOString(),
          })),
        }
      : {}),
  };
}

async function createTransitionRecords(
  transaction: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  input: {
    reportId: string;
    actorId: string;
    from: ReportStatus;
    to: ReportStatus;
    reason: string;
    correlationId: string;
  },
): Promise<void> {
  await transaction.statusHistory.create({
    data: {
      reportId: input.reportId,
      actorId: input.actorId,
      previousStatus: input.from,
      newStatus: input.to,
      reason: input.reason,
      correlationId: input.correlationId,
    },
  });
  await transaction.auditEvent.create({
    data: {
      actorId: input.actorId,
      reportId: input.reportId,
      action: "REPORT_STATUS_CHANGED",
      targetType: "REPORT",
      targetId: input.reportId,
      reason: input.reason,
      metadata: { from: input.from, to: input.to },
      correlationId: input.correlationId,
    },
  });
}
