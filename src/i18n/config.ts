export const locales = ["en", "yo", "ha", "ig", "pcm"] as const;
export type Locale = (typeof locales)[number];
export const localeCookie = "cxt_locale";
export const localeNames: Record<Locale, string> = { en: "English", yo: "Yorùbá", ha: "Hausa", ig: "Igbo", pcm: "Naijá Pidgin" };
export function isLocale(value: unknown): value is Locale { return typeof value === "string" && locales.some((locale) => locale === value); }
export function resolveLocale(value: unknown): Locale { return isLocale(value) ? value : "en"; }
export const formatLocales: Record<Locale, string> = { en: "en-NG", yo: "yo-NG", ha: "ha-NG", ig: "ig-NG", pcm: "pcm-NG" };
