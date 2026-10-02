import test from "node:test";
import assert from "node:assert/strict";
import { assertReportTransition } from "../src/domain/reporting/report-transition-policy";
import { reportStatuses } from "../src/domain/reporting/report-types";
import { needsLanguageReview, reportingLanguages } from "../src/domain/reporting/languages";
import { validateLanguageResult } from "../src/validation/processing";
import { updateDraftSchema, adminStatusSchema } from "../src/validation/reports";

test("only administrators can archive CLOSED or restore ARCHIVED to CLOSED", () => {
  for (const actor of ["REPORTER", "SYSTEM", "ADMINISTRATOR"] as const) {
    for (const status of reportStatuses) {
      const archive = () => assertReportTransition({ from: status, to: "ARCHIVED", actor, context: { manualOverrideAuthorized: true } });
      const restore = () => assertReportTransition({ from: "ARCHIVED", to: status, actor, context: { manualOverrideAuthorized: true } });
      if (actor === "ADMINISTRATOR" && status === "CLOSED") {
        assert.doesNotThrow(archive); assert.doesNotThrow(restore);
      } else {
        assert.throws(archive); assert.throws(restore);
      }
    }
  }
});
test("background processing cannot be closed then archived while the worker is running", () => {
  for (const from of ["SUBMITTED", "PROCESSING"] as const) {
    assert.throws(() => assertReportTransition({ from, to: "CLOSED", actor: "ADMINISTRATOR", context: { manualOverrideAuthorized: true } }));
  }
});
test("all selected languages are accepted and uncertain/mixed/unsupported/mismatched input needs review", () => {
  for (const language of reportingLanguages) {
    assert.equal(updateDraftSchema.parse({ narrativeChannel: "TEXT", declaredLanguage: language }).declaredLanguage, language);
    assert.equal(needsLanguageReview(language, 0.95, language, false), false);
    assert.equal(needsLanguageReview(language, 0.4, "auto", false), true);
    assert.equal(needsLanguageReview(language, 0.99, "auto", true), true);
  }
  for (const language of ["mixed", "other", "und"]) assert.equal(needsLanguageReview(language, 0.99, "auto", false), true);
  assert.equal(needsLanguageReview("en", 0.99, "yo", false), true);
  assert.equal(updateDraftSchema.safeParse({ narrativeChannel: "TEXT", declaredLanguage: "invalid" }).success, false);
});
test("translations cannot silently be omitted for non-English input", () => {
  const base = { detectedLanguage: "en", confidence: 0.9, normalizedText: "A suspicious account login.", englishTranslation: null, uncertain: false, reviewReason: null };
  assert.doesNotThrow(() => validateLanguageResult(base));
  for (const detectedLanguage of ["yo", "ha", "ig", "pcm", "mixed", "other", "und"]) {
    assert.throws(() => validateLanguageResult({ ...base, detectedLanguage }));
    assert.doesNotThrow(() => validateLanguageResult({ ...base, detectedLanguage, englishTranslation: "A suspicious account login." }));
  }
  assert.throws(() => validateLanguageResult({ ...base, confidence: 2 }));
  assert.throws(() => validateLanguageResult({ ...base, normalizedText: " " }));
});
test("archive and restoration requests require a version and meaningful reason", () => {
  for (const status of ["ARCHIVED", "CLOSED"]) {
    assert.equal(adminStatusSchema.safeParse({ status, reason: "", expectedVersion: 1 }).success, false);
    assert.equal(adminStatusSchema.safeParse({ status, reason: "Case completed", expectedVersion: 0 }).success, false);
    assert.equal(adminStatusSchema.safeParse({ status, reason: "Case completed", expectedVersion: 3 }).success, true);
  }
});
