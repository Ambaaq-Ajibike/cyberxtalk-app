"use client";

import { Toaster as SonnerToaster, type ToasterProps } from "sonner";

export function Toaster(props: ToasterProps) {
  return (
    <SonnerToaster
      theme="dark"
      position="top-right"
      richColors
      closeButton
      visibleToasts={4}
      toastOptions={{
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
