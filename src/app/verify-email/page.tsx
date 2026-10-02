import { getTranslations } from "@/i18n/server";
import type { Metadata } from "next";
import { AuthShell } from "@/features/auth/auth-shell";
import { VerifyEmailPanel } from "@/features/auth/verify-email-panel";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("Verify email") };
}

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; token?: string }>;
}) {
  const t = await getTranslations();
  const { email = "", token = "" } = await searchParams;
  return (
    <AuthShell
      title={t("Verify your email")}
      description={t("We are confirming that this email address belongs to you.")}
      footer={null}
    >
      {email && token ? (
        <VerifyEmailPanel email={email} token={token} />
      ) : (
        <p role="alert" className="text-sm text-danger">
          {t("This verification link is incomplete.")}{" "}</p>
      )}
    </AuthShell>
  );
}
