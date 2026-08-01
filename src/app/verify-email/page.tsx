import type { Metadata } from "next";
import { AuthShell } from "@/features/auth/auth-shell";
import { VerifyEmailPanel } from "@/features/auth/verify-email-panel";

export const metadata: Metadata = { title: "Verify email" };

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; token?: string }>;
}) {
  const { email = "", token = "" } = await searchParams;
  return (
    <AuthShell
      title="Verify your email"
      description="We are confirming that this email address belongs to you."
      footer={null}
    >
      {email && token ? (
        <VerifyEmailPanel email={email} token={token} />
      ) : (
        <p role="alert" className="text-sm text-danger">
          This verification link is incomplete.
        </p>
      )}
    </AuthShell>
  );
}
