"use client";
import { errorMessage } from "@/i18n/errors";
import { useTranslations } from "@/i18n/client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, LoaderCircle, XCircle } from "lucide-react";
import { apiClient, ApiClientError } from "@/services/api-client";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function VerifyEmailPanel({
  email,
  token,
}: {
  email: string;
  token: string;
}) {
  const t = useTranslations();
  const [state, setState] = useState<"loading" | "success" | "error">(
    "loading",
  );
  const [message, setMessage] = useState("Verifying your email address…");

  useEffect(() => {
    void apiClient
      .post<{ message: string }>("/api/v1/auth/verify-email", { email, token })
      .then(() => {
        setState("success");
        setMessage("Email address verified.");
      })
      .catch((error: unknown) => {
        setState("error");
        setMessage(
          error instanceof ApiClientError
            ? errorMessage(error, (key) => key)
            : "Email verification failed.",
        );
      });
  }, [email, token]);

  const Icon =
    state === "loading"
      ? LoaderCircle
      : state === "success"
        ? CheckCircle2
        : XCircle;
  return (
    <div className="text-center">
      <Icon
        className={cn(
          "mx-auto size-10",
          state === "loading" && "animate-spin text-primary",
          state === "success" && "text-success",
          state === "error" && "text-danger",
        )}
        aria-hidden="true"
      />
      <p role="status" className="mt-4 text-sm text-muted-foreground">
        {t(message)}
      </p>
      {state === "success" ? (
        <Link
          href="/login"
          className={cn(buttonVariants(), "mt-6")}
        >
          {t("Continue to sign in")}{" "}</Link>
      ) : null}
    </div>
  );
}
