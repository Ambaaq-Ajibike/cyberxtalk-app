"use client";
import { errorMessage, validationMessage } from "@/i18n/errors";
import { useTranslations } from "@/i18n/client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { registerSchema } from "@/validation/auth";
import { apiClient, ApiClientError } from "@/services/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";

type RegisterInput = z.infer<typeof registerSchema>;

export function RegisterForm() {
  const t = useTranslations();
  const [success, setSuccess] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  const submit = form.handleSubmit(async (input) => {
    setFormError(null);
    try {
      await apiClient.post<{ message: string }>(
        "/api/v1/auth/register",
        input,
      );
      setSuccess("Account created. Your verification email has been queued for delivery.");
      toast.success(t("Account created"), { description: t("Account created. Your verification email has been queued for delivery.") });
      form.reset();
    } catch (error: unknown) {
      const message =
        error instanceof ApiClientError
          ? errorMessage(error, (key) => key)
          : "Account creation failed. Try again.";
      setFormError(message);
      toast.error(t("Could not create account"), { description: t(message) });
    }
  });

  if (success) {
    return (
      <div
        role="status"
        className="rounded-lg border border-success/30 bg-success/5 p-4 text-sm text-success"
      >
        {t(success)}
      </div>
    );
  }

  return (
    <form className="space-y-5" onSubmit={submit} noValidate>
      {formError ? (
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger/5 p-3 text-sm text-danger"
        >
          {t(formError)}
        </div>
      ) : null}
      <Field
        id="name"
        label={t("Full name")}
        error={validationMessage(form.formState.errors.name?.message, t)}
      >
        <Input
          id="name"
          autoComplete="name"
          {...form.register("name")}
          aria-invalid={Boolean(form.formState.errors.name)}
        />
      </Field>
      <Field
        id="email"
        label={t("Email address")}
        error={validationMessage(form.formState.errors.email?.message, t)}
      >
        <Input
          id="email"
          type="email"
          autoComplete="email"
          {...form.register("email")}
          aria-invalid={Boolean(form.formState.errors.email)}
        />
      </Field>
      <Field
        id="password"
        label={t("Password")}
        hint={t("Include uppercase, lowercase, and a number.")}
        error={validationMessage(form.formState.errors.password?.message, t)}
      >
        <PasswordInput
          id="password"
          autoComplete="new-password"
          {...form.register("password")}
          aria-invalid={Boolean(form.formState.errors.password)}
        />
      </Field>
      <Button
        className="w-full"
        type="submit"
        disabled={form.formState.isSubmitting}
      >
        {form.formState.isSubmitting ? t("Creating account…") : t("Create account")}
      </Button>
    </form>
  );
}

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && !error ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
