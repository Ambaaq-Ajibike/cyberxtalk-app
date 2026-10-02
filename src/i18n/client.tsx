'use client';
import { createContext, useContext, useMemo } from "react";
import { createTranslator, type Messages } from "./translator";
import { formatLocales, type Locale } from "./config";
const LocaleContext = createContext<{ locale: Locale; messages: Messages }>({ locale: "en", messages: {} });
export function LocaleProvider({ locale, messages, children }: { locale: Locale; messages: Messages; children: React.ReactNode }) {
  const value = useMemo(() => ({ locale, messages }), [locale, messages]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}
export function useLocale() { return useContext(LocaleContext).locale; }
export function useTranslations() {
  const { messages } = useContext(LocaleContext);
  return useMemo(() => createTranslator(messages), [messages]);
}
export function useFormatLocale() { return formatLocales[useLocale()]; }
