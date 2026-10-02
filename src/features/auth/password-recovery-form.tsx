"use client";
import { errorMessage, validationMessage } from "@/i18n/errors";
import { useTranslations } from "@/i18n/client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { apiClient, ApiClientError } from "@/services/api-client";
import { forgotPasswordSchema, resetPasswordSchema } from "@/validation/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";

export function ForgotPasswordForm() {
  const t = useTranslations();
  const [message, setMessage] = useState<string | null>(null);
  const form = useForm<z.infer<typeof forgotPasswordSchema>>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });
  const submit = form.handleSubmit(async (input) => {
    try {
      await apiClient.post<{ message: string }>(
        "/api/v1/auth/forgot-password",
        input,
      );
      setMessage("If an account exists for that email, a password reset link has been sent.");
      toast.success(t("Request received"), { description: t("If an account exists for that email, a password reset link has been sent.") });
    } catch (caught: unknown) {
      const description =
        caught instanceof ApiClientError
          ? errorMessage(caught, t)
          : t("The reset request could not be sent.");
      toast.error(t("Request failed"), { description });
    }
  });
  if (message) return <p role="status" className="text-sm leading-6">{t(message)}</p>;
  return (
    <form className="space-y-5" onSubmit={submit} noValidate>
      <div className="space-y-2">
        <Label htmlFor="email">{t("Email address")}</Label>
        <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
        {form.formState.errors.email ? (
          <p className="text-sm text-danger">{validationMessage(form.formState.errors.email.message, t)}</p>
        ) : null}
      </div>
      <Button className="w-full" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? t("Sending…") : t("Send reset link")}
      </Button>
    </form>
  );
}

export function ResetPasswordForm({
  email,
  token,
}: {
  email: string;
  token: string;
}) {
  const t = useTranslations();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<{ password: string }>({ defaultValues: { password: "" } });
  const submit = form.handleSubmit(async ({ password }) => {
    setError(null);
    const parsed = resetPasswordSchema.safeParse({ email, token, password });
    if (!parsed.success) {
      setError(validationMessage(parsed.error.issues[0]?.message, (key) => key));
      return;
    }
    try {
      await apiClient.post("/api/v1/auth/reset-password", parsed.data);
      toast.success(t("Password updated"), {
        description: t("Sign in with your new password."),
      });
      router.push("/login?passwordReset=1");
    } catch (caught: unknown) {
      const message =
        caught instanceof ApiClientError
          ? errorMessage(caught, (key) => key)
          : "Password reset failed.";
      setError(message);
      toast.error(t("Password reset failed"), { description: t(message) });
    }
  });
  return (
    <form className="space-y-5" onSubmit={submit} noValidate>
      {error ? <p role="alert" className="text-sm text-danger">{t(error)}</p> : null}
      <div className="space-y-2">
        <Label htmlFor="password">{t("New password")}</Label>
        <PasswordInput
          id="password"
          autoComplete="new-password"
          {...form.register("password")}
        />
        <p className="text-xs text-muted-foreground">
          {t("Include uppercase, lowercase, and a number.")}{" "}</p>
      </div>
      <Button className="w-full" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? t("Resetting…") : t("Reset password")}
      </Button>
    </form>
  );
}
