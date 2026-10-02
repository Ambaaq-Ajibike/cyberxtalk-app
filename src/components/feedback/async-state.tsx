"use client";
import { useTranslations } from "@/i18n/client";

import { AlertCircle, Inbox, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LoadingState({ label = "Loading" }: { label?: string }) {
  const t = useTranslations();
  return (
    <div className="flex min-h-40 items-center justify-center gap-3 text-sm text-muted-foreground">
      <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
      <span>{t(label)}</span>
    </div>
  );
}

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-52 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card p-8 text-center">
      <div className="mb-4 rounded-full bg-muted p-3">
        <Inbox className="size-6 text-muted-foreground" aria-hidden="true" />
      </div>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">
        {description}
      </p>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  const t = useTranslations();
  return (
    <div
      role="alert"
      className="rounded-xl border border-danger/30 bg-danger/5 p-6"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 size-5 text-danger" aria-hidden="true" />
        <div>
          <h2 className="font-semibold text-danger">{t("Something went wrong")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{message}</p>
          {onRetry ? (
            <Button className="mt-4" variant="outline" onClick={onRetry}>
              {t("Try again")}{" "}</Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
