import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { AuthenticatedPrincipal } from "@/domain/identity/principal";
import { ApplicationError } from "@/domain/shared/application-error";
import { getEnvironment } from "@/config/env";
import { prisma } from "@/infrastructure/database/prisma";

export const anonymousReportCookie = "cxt_anonymous_report";

export function createAnonymousReportCapability(userId: string, reportId: string): string {
  const payload = Buffer.from(JSON.stringify({ userId, reportId, expiresAt: Date.now() + 2 * 60 * 60 * 1000 })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export async function requireAnonymousReportPrincipal(request: Request, reportId: string): Promise<AuthenticatedPrincipal> {
  const token = readCookie(request.headers.get("cookie"), anonymousReportCookie);
  const capability = token ? verify(token) : null;
  if (!capability || capability.reportId !== reportId || capability.expiresAt <= Date.now()) {
    throw new ApplicationError("AUTHENTICATION_REQUIRED", "This anonymous report session is no longer available.");
  }
  const user = await prisma.user.findFirst({
    where: { id: capability.userId, isAnonymous: true, reports: { some: { id: reportId, status: "DRAFT" } } },
    select: { id: true, email: true, name: true },
  });
  if (!user) throw new ApplicationError("RESOURCE_NOT_FOUND", "Anonymous report draft not found.");
  return { userId: user.id, email: user.email, name: user.name, role: "REPORTER", emailVerified: true };
}

function sign(payload: string): string {
  return createHmac("sha256", getEnvironment().AUTH_SECRET).update(payload).digest("base64url");
}

function verify(token: string): { userId: string; reportId: string; expiresAt: number } | null {
  const [payload, suppliedSignature] = token.split(".");
  if (!payload || !suppliedSignature) return null;
  const expectedSignature = sign(payload);
  const supplied = Buffer.from(suppliedSignature);
  const expected = Buffer.from(expectedSignature);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
  try {
    const value: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof value !== "object" || value === null || !("userId" in value) || !("reportId" in value) || !("expiresAt" in value) || typeof value.userId !== "string" || typeof value.reportId !== "string" || typeof value.expiresAt !== "number") return null;
    return { userId: value.userId, reportId: value.reportId, expiresAt: value.expiresAt };
  } catch { return null; }
}

function readCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const item of header.split(";")) {
    const [key, ...parts] = item.trim().split("=");
    if (key === name) return decodeURIComponent(parts.join("="));
  }
  return null;
}
