import Link from "next/link";
import {
  FilePlus2,
  LayoutDashboard,
  ListChecks,
  ScrollText,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { AuthenticatedPrincipal } from "@/domain/identity/principal";
import { SignOutButton } from "@/features/shell/sign-out-button";

export function AppShell({
  principal,
  children,
}: {
  principal: AuthenticatedPrincipal;
  children: React.ReactNode;
}) {
  const admin = principal.role === "ADMINISTRATOR";
  const links = admin
    ? [
        { href: "/admin", label: "Admin overview", icon: LayoutDashboard },
        { href: "/admin/reports", label: "Report queue", icon: ListChecks },
        { href: "/admin/users", label: "Users", icon: Users },
        { href: "/admin/logs", label: "Audit logs", icon: ScrollText },
      ]
    : [
        { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
        { href: "/reports", label: "My reports", icon: ListChecks },
        { href: "/reports/new", label: "New report", icon: FilePlus2 },
      ];

  return (
    <div className="h-dvh overflow-hidden lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="hidden h-dvh border-r border-border bg-card lg:flex lg:flex-col">
        <Link href="/" className="flex h-18 items-center gap-2 border-b px-6 font-semibold">
          <span className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </span>
          CyberXTalk
        </Link>
        <nav className="flex-1 space-y-1 p-4" aria-label="Main navigation">
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="border-t p-4">
          <div className="mb-3 px-3">
            <p className="truncate text-sm font-semibold">{principal.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {principal.email}
            </p>
          </div>
          <SignOutButton />
        </div>
      </aside>
      <div className="h-dvh min-w-0 overflow-y-auto overscroll-y-contain">
        <header className="sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur lg:hidden">
          <div className="flex min-h-16 items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2 font-semibold">
              <ShieldCheck className="size-5 text-primary" aria-hidden="true" />
              CyberXTalk
            </Link>
            <nav className="flex gap-1" aria-label="Mobile navigation">
              {links.slice(0, 3).map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  aria-label={label}
                  className="rounded-md p-2 text-muted-foreground hover:bg-muted"
                >
                  <Icon className="size-5" />
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
