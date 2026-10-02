import test from "node:test";
import assert from "node:assert/strict";

// An in-memory persistence boundary and provider stubs test orchestration without
// credentials, a database connection, external requests, or real incident data.
test("language results survive processing and uncertainty prevents automatic rejection", async () => {
  process.env.DATABASE_URL = "postgresql://unused:unused@localhost:5432/unused";
  process.env.AUTH_SECRET = "test-only-secret-that-is-at-least-32-characters";
  process.env.LOG_LEVEL = "fatal";
  let status = "SUBMITTED";
  let languageData: Record<string, unknown> = {};
  let translation: Record<string, unknown> | null = null;
  let submittedText = "";
  let original = "";
  let declared = "yo";
  const report = {
    findUnique: async () => ({ id: "c46f95a0-bc83-43a6-b59a-2cf09ac13d8f", status, reporterId: "reporter",
      narrativeChannel: "TEXT", declaredLanguage: declared, versions: [{ originalText: original }], evidence: [] }),
    update: async ({ data }: { data: { status: string } }) => { status = data.status; },
    updateMany: async ({ where, data }: { where: { status: string }; data: { status: string } }) => {
      if (status !== where.status) return { count: 0 };
      status = data.status; return { count: 1 };
    },
  };
  const db = {
    report,
    processingRun: { update: async ({ data }: { data: Record<string, unknown> }) => { languageData = { ...languageData, ...data }; } },
    processingStage: { upsert: async () => {}, update: async () => {}, updateMany: async () => {} },
    transcript: { updateMany: async () => {} },
    translation: { create: async ({ data }: { data: Record<string, unknown> }) => { translation = data; } },
    relevanceAssessment: { create: async () => {} },
    statusHistory: { create: async () => {} },
    notification: { create: async () => ({ id: "notification" }) },
    $executeRaw: async () => {},
    $transaction: async (operation: (transaction: unknown) => unknown) => operation(db),
  };
  Object.assign(globalThis, { prisma: db });
  const { OpenAiLanguageProvider } = await import("../src/infrastructure/ai/openai-language-provider");
  const { OpenAiClassificationProvider } = await import("../src/infrastructure/ai/openai-classification-provider");
  const { processSubmittedReportTask } = await import("../src/worker/tasks/process-submitted-report");
  const originalLanguageMethod = OpenAiLanguageProvider.prototype.process;
  const originalClassifierMethod = OpenAiClassificationProvider.prototype.process;
  try {
    for (const scenario of [
      { detected: "yo" as const, confidence: 0.4, selected: "yo", expected: "PENDING_ADMIN_REVIEW" },
      { detected: "en" as const, confidence: 0.99, selected: "yo", expected: "PENDING_ADMIN_REVIEW" },
      { detected: "en" as const, confidence: 0.99, selected: "en", expected: "OUT_OF_SCOPE" },
    ]) {
      status = "SUBMITTED"; languageData = {}; translation = null; declared = scenario.selected;
      original = "Original unmodified incident account with identifiers.";
      OpenAiLanguageProvider.prototype.process = async (text, hint) => {
        assert.equal(text, original); assert.equal(hint, declared);
        return { detectedLanguage: scenario.detected, confidence: scenario.confidence,
          normalizedText: "Prepared English account", englishTranslation: scenario.detected === "en" ? null : "Faithful English translation",
          uncertain: false, reviewReason: null };
      };
      OpenAiClassificationProvider.prototype.process = async (text) => {
        submittedText = text;
        return { relevance: { outcome: "OUT_OF_SCOPE", confidence: 0.99, reasonCode: "OTHER",
          reporterExplanation: "Unrelated content.", internalExplanation: "Unrelated content." }, classification: null };
      };
      await processSubmittedReportTask({ reportId: "c46f95a0-bc83-43a6-b59a-2cf09ac13d8f", processingRunId: "a64d3381-0c3e-4f87-b959-48972e4d5e61", schemaVersion: 1 }, {} as never);
      assert.equal(status, scenario.expected);
      assert.equal(submittedText, "Prepared English account");
      assert.equal(languageData.detectedLanguage, scenario.detected);
      assert.equal(languageData.normalizedText, "Prepared English account");
      assert.equal(languageData.languageReviewRequired, scenario.expected === "PENDING_ADMIN_REVIEW");
      assert.equal(original, "Original unmodified incident account with identifiers.");
      assert.equal(translation !== null, scenario.detected !== "en");
    }
    status = "SUBMITTED";
    OpenAiLanguageProvider.prototype.process = async () => { throw new Error("Provider unavailable"); };
    await processSubmittedReportTask({ reportId: "c46f95a0-bc83-43a6-b59a-2cf09ac13d8f", processingRunId: "a64d3381-0c3e-4f87-b959-48972e4d5e61", schemaVersion: 1 }, {} as never);
    assert.equal(status, "PROCESSING_FAILED");
  } finally {
    OpenAiLanguageProvider.prototype.process = originalLanguageMethod;
    OpenAiClassificationProvider.prototype.process = originalClassifierMethod;
  }
});

