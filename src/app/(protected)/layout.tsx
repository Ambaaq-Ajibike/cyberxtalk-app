import { redirect } from "next/navigation";
import { requirePrincipal } from "@/application/identity/get-principal";
import { AppShell } from "@/features/shell/app-shell";
import { ApplicationError } from "@/domain/shared/application-error";
import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const principal = await getPrincipalOrRedirect();
  return <AppShell principal={principal}>{children}</AppShell>;
}

async function getPrincipalOrRedirect() {
  try {
    return await requirePrincipal();
  } catch (error: unknown) {
    if (
      error instanceof ApplicationError &&
      error.code === "AUTHENTICATION_REQUIRED"
    ) {
      redirect("/login");
    }
    throw error;
  }
}
