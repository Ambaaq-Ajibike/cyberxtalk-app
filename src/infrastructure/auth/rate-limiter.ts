import "server-only";
import { createHash } from "node:crypto";
import { prisma } from "@/infrastructure/database/prisma";
import { ApplicationError } from "@/domain/shared/application-error";

export async function enforceRateLimit(input: {
  readonly scope: string;
  readonly identifier: string;
  readonly limit: number;
  readonly windowMs: number;
}): Promise<void> {
  const now = new Date();
  const key = createHash("sha256")
    .update(`${input.scope}:${input.identifier}`)
    .digest("hex");
  const existing = await prisma.rateLimitBucket.findUnique({ where: { key } });

  if (!existing || existing.expiresAt <= now) {
    await prisma.rateLimitBucket.upsert({
      where: { key },
      create: {
        key,
        count: 1,
        windowStart: now,
        expiresAt: new Date(now.getTime() + input.windowMs),
      },
      update: {
        count: 1,
        windowStart: now,
        expiresAt: new Date(now.getTime() + input.windowMs),
      },
    });
    return;
  }

  if (existing.count >= input.limit) {
    throw new ApplicationError(
      "RATE_LIMIT_EXCEEDED",
      "Too many attempts. Wait a while and try again.",
    );
  }

  await prisma.rateLimitBucket.update({
    where: { key },
    data: { count: { increment: 1 } },
  });
}

export function getRequestIdentifier(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown"
  );
}
