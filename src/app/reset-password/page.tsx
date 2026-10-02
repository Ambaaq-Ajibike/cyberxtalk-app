import { getTranslations } from "@/i18n/server";
import Link from "next/link";
import { AuthShell } from "@/features/auth/auth-shell";
import { ResetPasswordForm } from "@/features/auth/password-recovery-form";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; token?: string }>;
}) {
  const t = await getTranslations();
  const { email = "", token = "" } = await searchParams;
  return (
    <AuthShell
      title={t("Choose a new password")}
      description={t("This reset link is valid for one hour and can only be used once.")}
      footer={<Link className="font-semibold text-primary" href="/login">{t("Back to sign in")}</Link>}
    >
      {email && token ? (
        <ResetPasswordForm email={email} token={token} />
      ) : (
        <p role="alert" className="text-sm text-danger">
          {t("This reset link is incomplete. Request a new password reset email.")}{" "}</p>
      )}
    </AuthShell>
  );
}
