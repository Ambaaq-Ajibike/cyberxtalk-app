"use client";
import { useTranslations } from "@/i18n/client";

import { LogOut } from "lucide-react";
import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";

export function SignOutButton() {
  const t = useTranslations();
  return (
    <Button
      variant="ghost"
      className="justify-start"
      onClick={() => void signOut({ callbackUrl: "/" })}
    >
      <LogOut className="size-4" aria-hidden="true" />
      {t("Sign out")}{" "}</Button>
  );
}
