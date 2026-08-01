import "server-only";

import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/auth";

/**
 * Prevents an authenticated user from rendering a guest-only page.
 * Revoked or expired sessions are treated as unauthenticated so the user can
 * sign in again instead of being trapped on an error page.
 */
export async function redirectAuthenticatedUser(): Promise<void> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return;

    redirect(
      session.user.role === "ADMINISTRATOR" ? "/admin" : "/dashboard",
    );
  } catch (error: unknown) {
    if (isNextRedirect(error)) throw error;
  }
}

function isNextRedirect(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof error.digest === "string" &&
    error.digest.startsWith("NEXT_REDIRECT")
  );
}
