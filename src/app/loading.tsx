import { getTranslations } from "@/i18n/server";
import { LoadingState } from "@/components/feedback/async-state";

export default async function Loading() {
  const t = await getTranslations();
  return (
    <div
      className="fixed inset-0 z-[100] grid place-items-center bg-background/95 backdrop-blur-sm"
      role="status"
      aria-live="polite"
    >
      <LoadingState label={t("Loading…")} />
    </div>
  );
}
