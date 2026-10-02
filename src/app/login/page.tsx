import { getTranslations } from "@/i18n/server";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/features/auth/auth-shell";
import { LoginForm } from "@/features/auth/login-form";
import { redirectAuthenticatedUser } from "@/features/auth/redirect-authenticated-user";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("Sign in") };
}

export default async function LoginPage() {
  const t = await getTranslations();
  await redirectAuthenticatedUser();

  return (
    <AuthShell
      title={t("Welcome back")}
      description={t("Sign in to submit a report or view its status.")}
      footer={
        <>
          {t("Need an account?")}{" "}
          <Link className="font-semibold text-primary" href="/register">
            {t("Create one")}{" "}</Link>
        </>
      }
    >
      <LoginForm />
    </AuthShell>
  );
}
