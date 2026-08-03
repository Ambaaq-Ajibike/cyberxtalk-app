import "server-only";
import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { ApplicationError } from "@/domain/shared/application-error";
import type { AuthenticatedPrincipal } from "@/domain/identity/principal";
import { requireAnonymousReportPrincipal } from "@/infrastructure/auth/anonymous-report-capability";

export async function requirePrincipal(): Promise<AuthenticatedPrincipal> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.email) {
    throw new ApplicationError(
      "AUTHENTICATION_REQUIRED",
      "Sign in to continue.",
    );
  }

  return {
    userId: session.user.id,
    email: session.user.email,
    name: session.user.name ?? session.user.email,
    role: session.user.role,
    emailVerified: session.user.emailVerified,
  };
}

export async function requireVerifiedPrincipal(): Promise<AuthenticatedPrincipal> {
  const principal = await requirePrincipal();
  if (!principal.emailVerified) {
    throw new ApplicationError(
      "EMAIL_NOT_VERIFIED",
      "Verify your email address to continue.",
    );
  }
  return principal;
}

export async function requireAdministrator(): Promise<AuthenticatedPrincipal> {
  const principal = await requireVerifiedPrincipal();
  if (principal.role !== "ADMINISTRATOR") {
    throw new ApplicationError("FORBIDDEN", "Administrator access is required.");
  }
  return principal;
}

export async function requireReportPrincipal(
  request: Request,
  reportId: string,
): Promise<{ principal: AuthenticatedPrincipal; anonymous: boolean }> {
  try {
    return { principal: await requireVerifiedPrincipal(), anonymous: false };
  } catch (error: unknown) {
    if (!(error instanceof ApplicationError) || error.code !== "AUTHENTICATION_REQUIRED") throw error;
    return {
      principal: await requireAnonymousReportPrincipal(request, reportId),
      anonymous: true,
    };
  }
}
