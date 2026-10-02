import type {
  ReportDetails,
  ReportPage,
  ReporterOverview,
  ReportSummary,
} from "@/application/ports/report-store";
import { apiClient } from "@/services/api-client";
import type { ReportStatus } from "@/domain/reporting/report-types";

export const reportApi = {
  overview(): Promise<ReporterOverview> {
    return apiClient.get("/api/v1/reports/overview");
  },
  list(status?: ReportStatus, cursor?: string): Promise<ReportPage> {
    const query = new URLSearchParams();
    if (status) query.set("status", status);
    if (cursor) query.set("cursor", cursor);
    return apiClient.get(`/api/v1/reports?${query}`);
  },
  get(reportId: string): Promise<ReportDetails> {
    return apiClient.get(`/api/v1/reports/${reportId}`);
  },
  create(channel: "TEXT" | "VOICE"): Promise<ReportSummary> {
    return apiClient.post("/api/v1/reports", { narrativeChannel: channel });
  },
  createAnonymous(channel: "TEXT" | "VOICE"): Promise<ReportSummary> {
    return apiClient.post("/api/v1/public/reports", { narrativeChannel: channel });
  },
  updateDraft(
    reportId: string,
    input: {
      narrativeChannel: "TEXT" | "VOICE";
      declaredLanguage: string;
      text?: string;
      expectedVersion: number;
      incidentDate?: {
        precision: "EXACT" | "DATE_ONLY" | "APPROXIMATE" | "UNKNOWN";
        date?: string;
        timezone?: string;
        utcOffsetMinutes?: number;
      };
    },
  ): Promise<ReportSummary> {
    return apiClient.patch(`/api/v1/reports/${reportId}`, input);
  },
  submit(reportId: string, expectedVersion: number): Promise<ReportSummary> {
    return apiClient.post(`/api/v1/reports/${reportId}/submit`, {
      expectedVersion,
      privacyAccepted: true,
      accuracyAccepted: true,
      privacyVersion: "2026-07-30",
      accuracyVersion: "2026-07-30",
    });
  },
  requestReview(
    reportId: string,
    expectedVersion: number,
    reason: string,
  ): Promise<ReportSummary> {
    return apiClient.post(`/api/v1/reports/${reportId}/review-requests`, {
      expectedVersion,
      reason,
    });
  },
  async uploadVoice(
    reportId: string,
    blob: Blob,
    fileName: string,
    durationSeconds: number,
  ): Promise<{ id: string; durationSeconds: number | null }> {
    const authorization = await apiClient.post<{
      evidenceId: string;
      uploadUrl: string;
      fields: Record<string, string | number>;
      resourceType: "video";
    }>(
      `/api/v1/reports/${reportId}/evidence/upload-authorization`,
      {
        kind: "VOICE_NARRATIVE",
        originalName: fileName,
        mimeType: blob.type,
        sizeBytes: blob.size,
      },
    );
    const formData = new FormData();
    for (const [key, value] of Object.entries(authorization.fields)) {
      formData.append(key, String(value));
    }
    formData.append("file", blob, fileName);
    const upload = await fetch(authorization.uploadUrl, {
      method: "POST",
      body: formData,
    });
    const uploaded: unknown = await upload.json();
    if (
      !upload.ok ||
      typeof uploaded !== "object" ||
      uploaded === null ||
      !("public_id" in uploaded) ||
      typeof uploaded.public_id !== "string"
    ) {
      throw new Error("The voice recording could not be uploaded.");
    }
    return apiClient.post(
      `/api/v1/reports/${reportId}/evidence/complete`,
      {
        evidenceId: authorization.evidenceId,
        publicId: uploaded.public_id,
        resourceType: authorization.resourceType,
        recordedDurationSeconds: Math.round(durationSeconds),
      },
    );
  },
  async uploadImage(
    reportId: string,
    file: File,
  ): Promise<{ id: string }> {
    const authorization = await apiClient.post<{
      evidenceId: string;
      uploadUrl: string;
      fields: Record<string, string | number>;
      resourceType: "image";
    }>(`/api/v1/reports/${reportId}/evidence/upload-authorization`, {
      kind: "SUPPORTING_EVIDENCE",
      originalName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
    });
    const formData = new FormData();
    for (const [key, value] of Object.entries(authorization.fields)) {
      formData.append(key, String(value));
    }
    formData.append("file", file, file.name);
    const upload = await fetch(authorization.uploadUrl, { method: "POST", body: formData });
    const uploaded: unknown = await upload.json();
    if (!upload.ok || typeof uploaded !== "object" || uploaded === null || !("public_id" in uploaded) || typeof uploaded.public_id !== "string") {
      throw new Error("The supporting image could not be uploaded.");
    }
    return apiClient.post(`/api/v1/reports/${reportId}/evidence/complete`, {
      evidenceId: authorization.evidenceId,
      publicId: uploaded.public_id,
      resourceType: authorization.resourceType,
    });
  },
  deleteVoice(reportId: string, evidenceId: string): Promise<void> {
    return apiClient.delete(
      `/api/v1/reports/${reportId}/evidence/${evidenceId}`,
    );
  },
  deleteEvidence(reportId: string, evidenceId: string): Promise<void> {
    return apiClient.delete(`/api/v1/reports/${reportId}/evidence/${evidenceId}`);
  },
  deleteDraft(reportId: string, expectedVersion: number): Promise<void> {
    return apiClient.delete(`/api/v1/reports/${reportId}`, {
      expectedVersion,
    });
  },
};
