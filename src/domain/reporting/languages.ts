export const reportingLanguages = ["en", "yo", "ha", "ig", "pcm"] as const;
export const languageChoices = ["auto", ...reportingLanguages] as const;
export type ReportingLanguage = (typeof languageChoices)[number];
export const languageLabels: Record<ReportingLanguage, string> = {
  auto: "Detect automatically", en: "English", yo: "Yorùbá", ha: "Hausa", ig: "Igbo", pcm: "Nigerian Pidgin",
};

export function needsLanguageReview(detected: string, confidence: number, declared: string, uncertain: boolean): boolean {
  return uncertain || confidence < 0.8 ||
    !reportingLanguages.some((language) => language === detected) ||
    (declared !== "auto" && declared !== detected);
}
