import { getTranslations } from "@/i18n/server";
import Link from "next/link";
import { AuthShell } from "@/features/auth/auth-shell";
import { ForgotPasswordForm } from "@/features/auth/password-recovery-form";

export default async function ForgotPasswordPage() {
  const t = await getTranslations();
  return (
    <AuthShell
      title={t("Reset your password")}
      description={t("Enter your account email and we will send a time-limited reset link.")}
      footer={<Link className="font-semibold text-primary" href="/login">{t("Back to sign in")}</Link>}
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
