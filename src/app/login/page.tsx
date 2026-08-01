import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/features/auth/auth-shell";
import { LoginForm } from "@/features/auth/login-form";
import { redirectAuthenticatedUser } from "@/features/auth/redirect-authenticated-user";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  await redirectAuthenticatedUser();

  return (
    <AuthShell
      title="Welcome back"
      description="Sign in to submit a report or view its status."
      footer={
        <>
          Need an account?{" "}
          <Link className="font-semibold text-primary" href="/register">
            Create one
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthShell>
  );
}
