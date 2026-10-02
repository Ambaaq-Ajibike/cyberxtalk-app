import type { Task } from "graphile-worker";
import { prisma } from "@/infrastructure/database/prisma";
import { getLogger } from "@/infrastructure/observability/logger";
import { OpenAiClassificationProvider } from "@/infrastructure/ai/openai-classification-provider";
import { OpenAiTranscriptionProvider } from "@/infrastructure/ai/openai-transcription-provider";
import { processSubmittedReportJobSchema } from "@/validation/processing";
import { getEnvironment } from "@/config/env";

import { OpenAiLanguageProvider } from "@/infrastructure/ai/openai-language-provider";
import { needsLanguageReview } from "@/domain/reporting/languages";

const languageProvider = new OpenAiLanguageProvider();
const classifier = new OpenAiClassificationProvider();
const transcription = new OpenAiTranscriptionProvider();

export const processSubmittedReportTask: Task = async (payload) => {
  const environment = getEnvironment();
  const command = processSubmittedReportJobSchema.parse(payload);
  const logger = getLogger().child({
    operation: "process-submitted-report",
    reportId: command.reportId,
    processingRunId: command.processingRunId,
  });

  const report = await prisma.report.findUnique({
    where: { id: command.reportId },
    include: {
      versions: { orderBy: { version: "desc" }, take: 1 },
      evidence: true,
    },
  });
  if (
    !report ||
    (report.status !== "SUBMITTED" && report.status !== "PROCESSING")
  ) {
    logger.info({ event: "job.skipped", reason: "report-not-eligible" });
    return;
  }

  await prisma.$transaction(async (transaction) => {
    if (report.status === "SUBMITTED") {
      await transaction.report.update({
        where: { id: report.id },
        data: { status: "PROCESSING", version: { increment: 1 } },
      });
      await transaction.statusHistory.create({
        data: {
          reportId: report.id,
          previousStatus: "SUBMITTED",
          newStatus: "PROCESSING",
          reason: "Background processing started.",
          correlationId: command.processingRunId,
        },
      });
    }
    await transaction.processingRun.update({
      where: { id: command.processingRunId },
      data: { status: "RUNNING", startedAt: new Date() },
    });
  });

  try {
    let narrative = report.versions[0]?.originalText?.trim() ?? "";
    if (report.narrativeChannel === "VOICE") {
      const evidence = report.evidence.find(
        (item) =>
          item.kind === "VOICE_NARRATIVE" &&
          item.status === "AVAILABLE" &&
          item.cloudinaryPublicId,
      );
      if (!evidence?.cloudinaryPublicId) {
        throw new Error("Voice narrative evidence is unavailable.");
      }
      const transcript = await transcription.transcribe({
        publicId: evidence.cloudinaryPublicId,
        resourceType: evidence.cloudinaryResourceType ?? "video",
        fileName: evidence.originalName,
        mimeType: evidence.mimeType,
        declaredLanguage: report.declaredLanguage,
      });
      narrative = transcript.text;
      await prisma.transcript.create({
        data: {
          processingRunId: command.processingRunId,
          text: transcript.text,
          provider: "OPENAI",
          model: transcript.model,
        },
      });
    }

    await prisma.processingStage.upsert({
      where: { processingRunId_name: { processingRunId: command.processingRunId, name: "LANGUAGE" } },
      create: { processingRunId: command.processingRunId, name: "LANGUAGE", status: "RUNNING", attempt: 1,
        provider: "OPENAI", model: environment.OPENAI_CLASSIFICATION_MODEL, startedAt: new Date() },
      update: { status: "RUNNING", attempt: { increment: 1 }, startedAt: new Date(), completedAt: null, lastErrorCode: null },
    });
    const language = await languageProvider.process(narrative, report.declaredLanguage);
    await prisma.processingStage.update({
      where: { processingRunId_name: { processingRunId: command.processingRunId, name: "LANGUAGE" } },
      data: { status: "COMPLETED", completedAt: new Date() },
    });
    const languageReviewRequired = needsLanguageReview(language.detectedLanguage, language.confidence, report.declaredLanguage, language.uncertain);
    await prisma.processingRun.update({
      where: { id: command.processingRunId },
      data: { detectedLanguage: language.detectedLanguage, languageConfidence: language.confidence,
        normalizedText: language.normalizedText, languageReviewRequired,
        languageReviewReason: languageReviewRequired ? (language.reviewReason || "Language uncertainty or a mismatch with the selected language requires human review.") : null },
    });
    await prisma.transcript.updateMany({ where: { processingRunId: command.processingRunId }, data: { language: language.detectedLanguage } });
    if (language.englishTranslation) {
      await prisma.translation.create({
        data: {
          processingRunId: command.processingRunId,
          sourceLanguage: language.detectedLanguage,
          text: language.englishTranslation,
          provider: "OPENAI",
          model: environment.OPENAI_CLASSIFICATION_MODEL,
        },
      });
    }
    const result = await classifier.process(language.normalizedText);
    await prisma.relevanceAssessment.create({
      data: {
        reportId: report.id,
        processingRunId: command.processingRunId,
        outcome: result.relevance.outcome,
        confidence: result.relevance.confidence,
        reasonCode: result.relevance.reasonCode,
        reporterExplanation: result.relevance.reporterExplanation,
        internalExplanation: result.relevance.internalExplanation,
        provider: "OPENAI",
        model: environment.OPENAI_CLASSIFICATION_MODEL,
        policyVersion: "1",
      },
    });

    if (result.classification) {
      await prisma.classificationAssessment.create({
        data: {
          reportId: report.id,
          processingRunId: command.processingRunId,
          category: result.classification.category,
          categoryConfidence: result.classification.categoryConfidence,
          severity: result.classification.severity,
          severityConfidence: result.classification.severityConfidence,
          urgency: result.classification.urgency,
          urgencyConfidence: result.classification.urgencyConfidence,
          summary: result.classification.summary,
          explanation: result.classification.explanation,
          provider: "OPENAI",
          model: environment.OPENAI_CLASSIFICATION_MODEL,
          policyVersion: "1",
        },
      });
      await prisma.sensitivityFlag.createMany({
        data: result.classification.sensitivityFlags.map((code) => ({
          reportId: report.id,
          code,
          source: "OPENAI",
        })),
        skipDuplicates: true,
      });
    }

    const newStatus =
      result.relevance.outcome === "OUT_OF_SCOPE" &&
      result.relevance.confidence >= 0.7 && !languageReviewRequired
        ? "OUT_OF_SCOPE"
        : "PENDING_ADMIN_REVIEW";

    await prisma.$transaction(async (transaction) => {
      const updated = await transaction.report.updateMany({
        where: { id: report.id, status: "PROCESSING" },
        data: { status: newStatus, version: { increment: 1 } },
      });
      if (updated.count !== 1) throw new Error("Report is no longer processing.");
      await transaction.processingRun.update({
        where: { id: command.processingRunId },
        data: { status: "COMPLETED", completedAt: new Date() },
      });
      await transaction.statusHistory.create({
        data: {
          reportId: report.id,
          previousStatus: "PROCESSING",
          newStatus,
          reason:
            newStatus === "OUT_OF_SCOPE"
              ? result.relevance.reporterExplanation
              : "Automated processing completed and awaits administrator review.",
          correlationId: command.processingRunId,
        },
      });
      if (newStatus === "OUT_OF_SCOPE") {
        const notification = await transaction.notification.create({
          data: {
            reportId: report.id,
            userId: report.reporterId,
            templateKey: "REPORT_OUT_OF_SCOPE",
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
      }
    });
    logger.info({ event: "report.processing.completed", newStatus });
  } catch (error: unknown) {
    await prisma.processingStage.updateMany({
      where: { processingRunId: command.processingRunId, status: "RUNNING" },
      data: { status: "FAILED", completedAt: new Date(), lastErrorCode: "PROCESSING_FAILED" },
    });
    await prisma.$transaction(async (transaction) => {
      const updated = await transaction.report.updateMany({
        where: { id: report.id, status: "PROCESSING" },
        data: { status: "PROCESSING_FAILED", version: { increment: 1 } },
      });
      await transaction.processingRun.update({
        where: { id: command.processingRunId },
        data: {
          status: "FAILED",
          lastErrorCode: "PROCESSING_FAILED",
          completedAt: new Date(),
        },
      });
      if (updated.count !== 1) return;
      await transaction.statusHistory.create({
        data: {
          reportId: report.id,
          previousStatus: "PROCESSING",
          newStatus: "PROCESSING_FAILED",
          reason: "Automated processing failed and requires retry.",
          correlationId: command.processingRunId,
        },
      });
    });
    logger.error({ event: "report.processing.failed", err: error });
    // The report now exposes a deliberate administrator-controlled retry.
    // Returning prevents Graphile from retrying a job whose run was finalized.
  }
};
