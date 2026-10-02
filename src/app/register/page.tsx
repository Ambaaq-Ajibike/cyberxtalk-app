import { getTranslations } from "@/i18n/server";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/features/auth/auth-shell";
import { RegisterForm } from "@/features/auth/register-form";
import { redirectAuthenticatedUser } from "@/features/auth/redirect-authenticated-user";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("Create account") };
}

export default async function RegisterPage() {
  const t = await getTranslations();
  await redirectAuthenticatedUser();

  return (
    <AuthShell
      title={t("Create your account")}
      description={t("Use your verified email to submit and track incident reports.")}
      footer={
        <>
          {t("Already have an account?")}{" "}
          <Link className="font-semibold text-primary" href="/login">
            {t("Sign in")}{" "}</Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
