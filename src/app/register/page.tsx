import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/features/auth/auth-shell";
import { RegisterForm } from "@/features/auth/register-form";
import { redirectAuthenticatedUser } from "@/features/auth/redirect-authenticated-user";

export const metadata: Metadata = { title: "Create account" };

export default async function RegisterPage() {
  await redirectAuthenticatedUser();

  return (
    <AuthShell
      title="Create your account"
      description="Use your verified email to submit and track incident reports."
      footer={
        <>
          Already have an account?{" "}
          <Link className="font-semibold text-primary" href="/login">
            Sign in
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
