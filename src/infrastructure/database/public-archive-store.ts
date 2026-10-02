import "server-only";
import { prisma } from "./prisma";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";

// A separate public projection: never reuse the authenticated report DTO.
export const archivedReportWhere = { status: "ARCHIVED" } as const;
export const publicArchiveSummarySelect = {
  id: true, reference: true, archivedAt: true, submittedAt: true,
  approvedCategory: true, approvedSeverity: true, approvedUrgency: true,
} satisfies Prisma.ReportSelect;
export const publicArchiveDetailSelect = {
  ...publicArchiveSummarySelect,
  narrativeChannel: true, incidentDate: true, incidentOccurredAtUtc: true,
  versions: { where: { type: "SUBMISSION" }, orderBy: { version: "desc" }, take: 1, select: { originalText: true } },
  processingRuns: { orderBy: { createdAt: "desc" }, take: 1, select: {
    normalizedText: true,
    transcripts: { orderBy: { createdAt: "desc" }, take: 1, select: { text: true } },
    translations: { orderBy: { createdAt: "desc" }, take: 1, select: { text: true } },
  } },
  classifications: { orderBy: { createdAt: "desc" }, take: 1, select: {
    category: true, severity: true, urgency: true, summary: true, explanation: true,
  } },
  evidence: { where: { status: "AVAILABLE", deletedAt: null, kind: { in: ["VOICE_NARRATIVE", "SUPPORTING_EVIDENCE"] } },
    orderBy: { createdAt: "asc" }, select: { id: true, kind: true, mimeType: true, originalName: true } },
  statusHistory: { orderBy: { createdAt: "asc" }, select: { id: true, newStatus: true, reason: true, createdAt: true } },
  clarifications: { orderBy: { createdAt: "asc" }, select: { id: true, question: true, response: { select: { response: true } } } },
} satisfies Prisma.ReportSelect;

export async function listPublicArchive(page: number, pageSize: number, database: Pick<PrismaClient, "report"> = prisma) {
  const total = await database.report.count({ where: archivedReportWhere });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, totalPages);
  const items = await database.report.findMany({
    where: archivedReportWhere, select: publicArchiveSummarySelect,
    orderBy: [{ archivedAt: "desc" }, { id: "desc" }],
    take: pageSize, skip: (currentPage - 1) * pageSize,
  });
  return { items, total, page: currentPage, pageSize, totalPages };
}
export function getPublicArchivedReport(id: string, database: Pick<PrismaClient, "report"> = prisma) {
  return database.report.findFirst({ where: { ...archivedReportWhere, id }, select: publicArchiveDetailSelect });
}
export function getPublicArchivedEvidence(reportId: string, evidenceId: string, database: Pick<PrismaClient, "evidenceItem"> = prisma) {
  return database.evidenceItem.findFirst({
    where: { id: evidenceId, reportId, report: archivedReportWhere, status: "AVAILABLE", deletedAt: null,
      kind: { in: ["VOICE_NARRATIVE", "SUPPORTING_EVIDENCE"] } },
    select: { cloudinaryPublicId: true, cloudinaryResourceType: true, mimeType: true },
  });
}
