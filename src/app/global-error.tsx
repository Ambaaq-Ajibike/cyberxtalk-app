"use client";
import { useSyncExternalStore } from "react";
import { localeCookie, resolveLocale } from "@/i18n/config";
import { fatalMessages } from "@/i18n/fatal-messages";
import { createTranslator } from "@/i18n/translator";

const subscribe = () => () => {};
const snapshot = () => resolveLocale(document.cookie.split("; ").find((part) => part.startsWith(`${localeCookie}=`))?.split("=")[1]);

import { Button } from "@/components/ui/button";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const locale = useSyncExternalStore(subscribe, snapshot, () => "en" as const);
  const t = createTranslator(fatalMessages[locale]);
  return (
    <html lang={locale}>
      <body>
        <main className="grid min-h-screen place-items-center px-4 text-center">
          <div>
            <h1 className="text-3xl font-semibold">{t("Something went wrong")}</h1>
            <p className="mt-3 text-muted-foreground">{t("The problem was logged. You can safely try again.")}</p>
            <Button className="mt-6" onClick={reset}>{t("Try again")}</Button>
          </div>
        </main>
      </body>
    </html>
  );
}
