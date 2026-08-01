import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "@/infrastructure/database/prisma";
import { hashToken } from "@/infrastructure/auth/tokens";
import { resetPasswordSchema } from "@/validation/auth";
import { withApiLogging } from "@/lib/api-response";
import { ApplicationError } from "@/domain/shared/application-error";

export async function POST(request: Request): Promise<Response> {
  return withApiLogging(request, "reset-password", async (correlationId) => {
    const input = resetPasswordSchema.parse(await request.json());
    const tokenHash = hashToken(input.token);
    const resetToken = await prisma.passwordResetToken.findFirst({
      where: {
        email: input.email,
        tokenHash,
        expiresAt: { gt: new Date() },
        usedAt: null,
      },
    });
    if (!resetToken) {
      throw new ApplicationError(
        "VALIDATION_FAILED",
        "This password reset link is invalid or has expired.",
      );
    }
    const passwordHash = await bcrypt.hash(input.password, 12);
    await prisma.$transaction(async (transaction) => {
      const user = await transaction.user.update({
        where: { email: input.email },
        data: { passwordHash },
      });
      await transaction.passwordResetToken.deleteMany({
        where: { email: input.email },
      });
      await transaction.session.deleteMany({ where: { userId: user.id } });
      await transaction.auditEvent.create({
        data: {
          actorId: user.id,
          action: "PASSWORD_RESET",
          targetType: "USER",
          targetId: user.id,
          correlationId,
        },
      });
    });
    return NextResponse.json({ message: "Your password has been reset." });
  });
}
