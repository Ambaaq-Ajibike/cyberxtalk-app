import { NextResponse } from "next/server";
import { prisma } from "@/infrastructure/database/prisma";
import { createOpaqueToken } from "@/infrastructure/auth/tokens";
import { enforceRateLimit, getRequestIdentifier } from "@/infrastructure/auth/rate-limiter";
import { forgotPasswordSchema } from "@/validation/auth";
import { withApiLogging } from "@/lib/api-response";

const SAFE_MESSAGE =
  "If an account exists for that email, a password reset link has been sent.";

export async function POST(request: Request): Promise<Response> {
  return withApiLogging(request, "forgot-password", async () => {
    await enforceRateLimit({
      scope: "auth:forgot-password",
      identifier: getRequestIdentifier(request),
      limit: 5,
      windowMs: 60 * 60 * 1000,
    });
    const input = forgotPasswordSchema.parse(await request.json());
    const user = await prisma.user.findUnique({ where: { email: input.email } });
    if (!user) return NextResponse.json({ message: SAFE_MESSAGE });

    const { token, tokenHash } = createOpaqueToken();
    const resetUrl = new URL("/reset-password", process.env.APP_URL);
    resetUrl.searchParams.set("email", input.email);
    resetUrl.searchParams.set("token", token);
    await prisma.$transaction(async (transaction) => {
      await transaction.passwordResetToken.deleteMany({
        where: { email: input.email },
      });
      await transaction.passwordResetToken.create({
        data: {
          email: input.email,
          tokenHash,
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      });
      const notification = await transaction.notification.create({
        data: {
          userId: user.id,
          templateKey: "PASSWORD_RESET",
          templateVersion: "1",
        },
      });
      await transaction.$executeRaw`
        SELECT graphile_worker.add_job(
          'send_notification',
          json_build_object(
            'notificationId', ${notification.id}::text,
            'actionUrl', ${resetUrl.toString()}::text,
            'schemaVersion', 1
          ),
          max_attempts := 5
        )
      `;
    });
    return NextResponse.json({ message: SAFE_MESSAGE });
  });
}
