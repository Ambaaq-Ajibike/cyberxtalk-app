import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "@/infrastructure/database/prisma";
import { createOpaqueToken } from "@/infrastructure/auth/tokens";
import {
  enforceRateLimit,
  getRequestIdentifier,
} from "@/infrastructure/auth/rate-limiter";
import { registerSchema } from "@/validation/auth";
import { withApiLogging } from "@/lib/api-response";
import { ApplicationError } from "@/domain/shared/application-error";

export async function POST(request: Request): Promise<Response> {
  return withApiLogging(request, "register-user", async (correlationId) => {
    await enforceRateLimit({
      scope: "auth:register",
      identifier: getRequestIdentifier(request),
      limit: 5,
      windowMs: 60 * 60 * 1000,
    });
    const input = registerSchema.parse(await request.json());
    const existing = await prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });
    if (existing) {
      throw new ApplicationError(
        "RESOURCE_CONFLICT",
        "An account already exists for this email address.",
      );
    }

    const { token, tokenHash } = createOpaqueToken();
    const passwordHash = await bcrypt.hash(input.password, 12);
    const verificationUrl = new URL("/verify-email", process.env.APP_URL);
    verificationUrl.searchParams.set("email", input.email);
    verificationUrl.searchParams.set("token", token);

    await prisma.$transaction(async (transaction) => {
      const user = await transaction.user.create({
        data: {
          name: input.name,
          email: input.email,
          passwordHash,
        },
      });
      await transaction.verificationToken.create({
        data: {
          identifier: input.email,
          tokenHash,
          expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });
      const notification = await transaction.notification.create({
        data: {
          userId: user.id,
          templateKey: "EMAIL_VERIFICATION",
          templateVersion: "1",
        },
      });
      await transaction.auditEvent.create({
        data: {
          actorId: user.id,
          action: "USER_REGISTERED",
          targetType: "USER",
          targetId: user.id,
          correlationId,
        },
      });
      await transaction.$executeRaw`
        SELECT graphile_worker.add_job(
          'send_notification',
          json_build_object(
            'notificationId', ${notification.id}::text,
            'actionUrl', ${verificationUrl.toString()}::text,
            'schemaVersion', 1
          ),
          max_attempts := 5
        )
      `;
    });

    return NextResponse.json(
      {
        message:
          "Account created. Your verification email has been queued for delivery.",
      },
      { status: 201 },
    );
  });
}
