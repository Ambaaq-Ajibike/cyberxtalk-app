"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const links = [
  { href: "/report", label: "Report an incident" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/safety", label: "Safety & privacy" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQs" },
  { href: "/contact", label: "Contact" },
] as const;

export function PublicNav() {
  const pathname = usePathname();
  return (
    <nav className="hidden h-full items-center gap-1 lg:flex" aria-label="Main navigation">
      {links.map((link) => {
        const active = pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex h-full items-center px-3 text-sm font-medium text-muted-foreground transition hover:text-foreground",
              active && "text-primary",
            )}
          >
            {link.label}
            {active ? <span className="absolute inset-x-3 bottom-0 h-0.5 bg-primary shadow-[0_0_10px_var(--primary)]" /> : null}
          </Link>
        );
      })}
    </nav>
  );
}
