"use client";
import { validationMessage } from "@/i18n/errors";
import { useTranslations } from "@/i18n/client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { loginSchema } from "@/validation/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import Link from "next/link";

type LoginInput = z.infer<typeof loginSchema>;

export function LoginForm() {
  const t = useTranslations();
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const submit = form.handleSubmit(async (input) => {
    setFormError(null);
    const result = await signIn("credentials", {
      email: input.email,
      password: input.password,
      redirect: false,
    });
    if (!result?.ok) {
      const message = ("The email or password is incorrect.");
      setFormError(message);
      toast.error(t("Sign-in failed"), { description: t(message) });
      return;
    }
    toast.success(t("Welcome back"), { description: t("You are now signed in.") });
    router.push("/dashboard");
    router.refresh();
  });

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
      <div className="space-y-2">
        <Label htmlFor="email">{t("Email address")}</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          {...form.register("email")}
        />
        {form.formState.errors.email ? (
          <p className="text-sm text-danger">
            {validationMessage(form.formState.errors.email.message, t)}
          </p>
        ) : null}
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="password">{t("Password")}</Label>
          <Link className="text-sm font-medium text-primary" href="/forgot-password">
            {t("Forgot password?")}{" "}</Link>
        </div>
        <PasswordInput
          id="password"
          autoComplete="current-password"
          {...form.register("password")}
        />
      </div>
      <Button
        className="w-full"
        type="submit"
        disabled={form.formState.isSubmitting}
      >
        {form.formState.isSubmitting ? t("Signing in…") : t("Sign in")}
      </Button>
    </form>
  );
}
