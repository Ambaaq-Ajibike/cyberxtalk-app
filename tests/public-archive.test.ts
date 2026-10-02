import test from "node:test";
import assert from "node:assert/strict";
import type { PrismaClient } from "../src/generated/prisma/client";

test("public archive restricts list, detail and attachments to archived records, including after restoration", async () => {
  process.env.DATABASE_URL = "postgresql://unused:unused@localhost:5432/unused";
  process.env.AUTH_SECRET = "test-only-secret-that-is-at-least-32-characters";
  const store = await import("../src/infrastructure/database/public-archive-store");
  let status = "ARCHIVED";
  const report = { id: "archived", reference: "CXT-TEST" };
  const database = {
    report: {
      count: async ({ where }: { where: { status: string } }) => { assert.equal(where.status, "ARCHIVED"); return 1; },
      findMany: async ({ where, take, skip, select }: { where: { status: string }; take: number; skip: number; select: unknown }) => {
        assert.equal(where.status, "ARCHIVED"); assert.equal(take, 20); assert.equal(skip, 0);
        assert.deepEqual(select, store.publicArchiveSummarySelect); return [report];
      },
      findFirst: async ({ where, select }: { where: { status: string; id: string }; select: unknown }) => {
        assert.equal(where.status, "ARCHIVED"); assert.deepEqual(select, store.publicArchiveDetailSelect);
        return where.id === report.id && where.status === status ? report : null;
      },
    },
    evidenceItem: { findFirst: async ({ where }: { where: { id: string; reportId: string; report: { status: string }; status: string; deletedAt: null; kind: { in: string[] } } }) => {
      assert.equal(where.report.status, "ARCHIVED"); assert.equal(where.status, "AVAILABLE"); assert.equal(where.deletedAt, null);
      assert.deepEqual(where.kind.in, ["VOICE_NARRATIVE", "SUPPORTING_EVIDENCE"]);
      return where.reportId === report.id && where.id === "attachment" && where.report.status === status ? { mimeType: "image/png" } : null;
    } },
  } as unknown as PrismaClient;
  const page = await store.listPublicArchive(999, 20, database);
  assert.equal(page.page, 1); assert.equal(page.items.length, 1);
  assert.ok(await store.getPublicArchivedReport("archived", database));
  assert.ok(await store.getPublicArchivedEvidence("archived", "attachment", database));
  assert.equal(await store.getPublicArchivedEvidence("another-report", "attachment", database), null);
  for (const value of ["CLOSED", "DRAFT", "PROCESSING", "RESOLVED"]) {
    status = value;
    assert.equal(await store.getPublicArchivedReport("archived", database), null);
    assert.equal(await store.getPublicArchivedEvidence("archived", "attachment", database), null);
  }
  const projection = JSON.stringify(store.publicArchiveDetailSelect);
  for (const privateField of ["reporter", "reporterId", "internalNotes", "draftText", "cloudinaryPublicId", "actorId", "correlationId", "structuredSnapshot"]) {
    assert.equal(projection.includes(`"${privateField}"`), false, privateField);
  }
});
