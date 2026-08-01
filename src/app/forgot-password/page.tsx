import Link from "next/link";
import { AuthShell } from "@/features/auth/auth-shell";
import { ForgotPasswordForm } from "@/features/auth/password-recovery-form";

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Reset your password"
      description="Enter your account email and we will send a time-limited reset link."
      footer={<Link className="font-semibold text-primary" href="/login">Back to sign in</Link>}
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
