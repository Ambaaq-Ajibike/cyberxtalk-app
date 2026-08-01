"use client";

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
  const [message, setMessage] = useState<string | null>(null);
  const form = useForm<z.infer<typeof forgotPasswordSchema>>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });
  const submit = form.handleSubmit(async (input) => {
    try {
      const result = await apiClient.post<{ message: string }>(
        "/api/v1/auth/forgot-password",
        input,
      );
      setMessage(result.message);
      toast.success("Request received", { description: result.message });
    } catch (caught: unknown) {
      const description =
        caught instanceof ApiClientError
          ? caught.message
          : "The reset request could not be sent.";
      toast.error("Request failed", { description });
    }
  });
  if (message) return <p role="status" className="text-sm leading-6">{message}</p>;
  return (
    <form className="space-y-5" onSubmit={submit} noValidate>
      <div className="space-y-2">
        <Label htmlFor="email">Email address</Label>
        <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
        {form.formState.errors.email ? (
          <p className="text-sm text-danger">{form.formState.errors.email.message}</p>
        ) : null}
      </div>
      <Button className="w-full" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Sending…" : "Send reset link"}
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
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<{ password: string }>({ defaultValues: { password: "" } });
  const submit = form.handleSubmit(async ({ password }) => {
    setError(null);
    const parsed = resetPasswordSchema.safeParse({ email, token, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid password.");
      return;
    }
    try {
      await apiClient.post("/api/v1/auth/reset-password", parsed.data);
      toast.success("Password updated", {
        description: "Sign in with your new password.",
      });
      router.push("/login?passwordReset=1");
    } catch (caught: unknown) {
      const message =
        caught instanceof ApiClientError
          ? caught.message
          : "Password reset failed.";
      setError(message);
      toast.error("Password reset failed", { description: message });
    }
  });
  return (
    <form className="space-y-5" onSubmit={submit} noValidate>
      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
      <div className="space-y-2">
        <Label htmlFor="password">New password</Label>
        <PasswordInput
          id="password"
          autoComplete="new-password"
          {...form.register("password")}
        />
        <p className="text-xs text-muted-foreground">
          Use 10 or more characters with uppercase, lowercase, and a number.
        </p>
      </div>
      <Button className="w-full" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Resetting…" : "Reset password"}
      </Button>
    </form>
  );
}
