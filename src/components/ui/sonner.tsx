"use client";

import { useTranslations } from "@/i18n/client";
import { Toaster as SonnerToaster, type ToasterProps } from "sonner";

export function Toaster(props: ToasterProps) {
  const t = useTranslations();
  return (
    <SonnerToaster
      theme="dark"
      containerAriaLabel={t("Notifications")}
      position="top-right"
      richColors
      closeButton
      visibleToasts={4}
      toastOptions={{
        closeButtonAriaLabel: t("Close notification"),
        duration: 5_000,
        classNames: {
          toast:
            "border-border bg-card text-card-foreground shadow-xl shadow-black/20",
          description: "text-muted-foreground",
          actionButton: "bg-primary text-primary-foreground",
          cancelButton: "bg-muted text-muted-foreground",
          closeButton: "border-border bg-card text-card-foreground",
        },
      }}
      {...props}
    />
  );
}
