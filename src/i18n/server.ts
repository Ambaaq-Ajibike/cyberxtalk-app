import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { localeCookie, resolveLocale, type Locale } from "./config";
import { createTranslator } from "./translator";
const loaders = {
  en: () => import("./messages/en.json").then((module) => module.default),
  yo: () => import("./messages/yo.json").then((module) => module.default),
  ha: () => import("./messages/ha.json").then((module) => module.default),
  ig: () => import("./messages/ig.json").then((module) => module.default),
  pcm: () => import("./messages/pcm.json").then((module) => module.default),
};
export const getLocale = cache(async () => resolveLocale((await cookies()).get(localeCookie)?.value));
export const getMessages = cache(async (locale: Locale) => loaders[locale]());
export async function getTranslations() { return createTranslator(await getMessages(await getLocale())); }
