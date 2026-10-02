import { getTranslations } from "@/i18n/server";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default async function NotFound() {
  const t = await getTranslations();
  return (
    <main className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <p className="text-sm font-semibold text-primary">404</p>
        <h1 className="mt-3 text-3xl font-semibold">{t("Page not found")}</h1>
        <p className="mt-3 text-muted-foreground">{t("The requested page does not exist.")}</p>
        <Link className={buttonVariants({ className: "mt-6" })} href="/">
          {t("Return home")}{" "}</Link>
      </div>
    </main>
  );
}
