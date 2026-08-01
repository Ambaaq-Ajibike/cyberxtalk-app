import { NextResponse } from "next/server";
import { prisma } from "@/infrastructure/database/prisma";
import { hashToken } from "@/infrastructure/auth/tokens";
import { verifyEmailSchema } from "@/validation/auth";
import { withApiLogging } from "@/lib/api-response";
import { ApplicationError } from "@/domain/shared/application-error";

export async function POST(request: Request): Promise<Response> {
  return withApiLogging(request, "verify-email", async (correlationId) => {
    const input = verifyEmailSchema.parse(await request.json());
    const tokenHash = hashToken(input.token);
    const verification = await prisma.verificationToken.findUnique({
      where: {
        identifier_tokenHash: {
          identifier: input.email,
          tokenHash,
        },
      },
    });

    if (!verification || verification.expires <= new Date()) {
      throw new ApplicationError(
        "VALIDATION_FAILED",
        "This verification link is invalid or has expired.",
      );
    }

    await prisma.$transaction(async (transaction) => {
      const user = await transaction.user.update({
        where: { email: input.email },
        data: { emailVerified: new Date() },
      });
      await transaction.verificationToken.delete({
        where: {
          identifier_tokenHash: {
            identifier: input.email,
            tokenHash,
          },
        },
      });
      await transaction.auditEvent.create({
        data: {
          actorId: user.id,
          action: "EMAIL_VERIFIED",
          targetType: "USER",
          targetId: user.id,
          correlationId,
        },
      });
    });

    return NextResponse.json({ message: "Email address verified." });
  });
}
