ALTER TYPE "ReportStatus" ADD VALUE 'ARCHIVED';
ALTER TABLE "Report" ADD COLUMN "declaredLanguage" TEXT NOT NULL DEFAULT 'auto', ADD COLUMN "archivedAt" TIMESTAMP(3);
ALTER TABLE "ProcessingRun"
  ADD COLUMN "detectedLanguage" TEXT,
  ADD COLUMN "languageConfidence" DOUBLE PRECISION,
  ADD COLUMN "normalizedText" TEXT,
  ADD COLUMN "languageReviewRequired" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "languageReviewReason" TEXT;
