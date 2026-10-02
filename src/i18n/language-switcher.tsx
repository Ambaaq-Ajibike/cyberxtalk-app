'use client';
import { useId, useState, useTransition } from "react";
import { useLocale, useTranslations } from "./client";
import { changeLocale } from "./actions";
import { locales, localeNames } from "./config";
export function LanguageSwitcher() {
  const locale = useLocale();
  const t = useTranslations();
  const id = useId();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState(false);
  return <div className="min-w-0">
    <label htmlFor={id} className="sr-only">{t("App language")}</label>
    <select id={id} value={locale} disabled={pending} aria-busy={pending}
      className="h-9 max-w-36 rounded-md border border-input bg-card px-2 text-sm text-foreground"
      onChange={(event) => { const value = event.target.value; setError(false); startTransition(async () => { try { await changeLocale(value); } catch { setError(true); } }); }}>
      {locales.map((code) => <option key={code} value={code} lang={code}>{localeNames[code]}</option>)}
    </select>
    {error ? <p role="alert" className="mt-1 text-xs text-danger">{t("Language could not be changed. Try again.")}</p> : null}
  </div>;
}
