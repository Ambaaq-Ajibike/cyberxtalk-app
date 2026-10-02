"use client";
import { useTranslations } from "@/i18n/client";

import Link from "next/link";
import { publicLinks } from "./public-links";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const links = publicLinks;

export function PublicNav() {
  const t = useTranslations();
  const pathname = usePathname();
  return (
    <nav className="hidden h-full items-center gap-1 xl:flex" aria-label={t("Main navigation")}>
      {links.map((link) => {
        const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex h-full items-center px-2 text-sm font-medium text-muted-foreground transition hover:text-foreground",
              active && "text-primary",
            )}
          >
            {t(link.label)}
            {active ? <span className="absolute inset-x-3 bottom-0 h-0.5 bg-primary shadow-[0_0_10px_var(--primary)]" /> : null}
          </Link>
        );
      })}
    </nav>
  );
}
