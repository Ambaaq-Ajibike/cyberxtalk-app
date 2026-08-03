import Image from "next/image";
import Link from "next/link";
import { Activity, ArrowRight, Menu, ShieldCheck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PublicNav } from "@/features/public/public-nav";

const links = [
  { href: "/report", label: "Report an incident" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/safety", label: "Safety & privacy" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQs" },
  { href: "/contact", label: "Contact" },
] as const;

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-card/95 backdrop-blur">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Brand />
        <PublicNav />
        <div className="hidden items-center gap-2 sm:flex">
          <Link href="/login" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>Sign in</Link>
          <Link href="/report" className={cn(buttonVariants({ size: "sm" }))}>Report an incident</Link>
        </div>
        <details className="relative sm:hidden">
          <summary className={cn(buttonVariants({ variant: "outline", size: "icon" }), "list-none cursor-pointer")}>
            <Menu className="size-5" aria-hidden="true" />
            <span className="sr-only">Open navigation</span>
          </summary>
          <nav className="absolute right-0 top-12 w-64 rounded-xl border border-border bg-card p-3 shadow-xl" aria-label="Mobile navigation">
            {[...links, { href: "/login", label: "Sign in" }].map((link) => (
              <Link key={link.href} href={link.href} className="block rounded-lg px-3 py-3 text-sm font-medium hover:bg-muted">
                {link.label}
              </Link>
            ))}
          </nav>
        </details>
      </div>
      <div className="h-px bg-gradient-to-r from-transparent via-primary/70 to-transparent" />
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="mt-auto shrink-0 border-t border-border bg-card text-foreground">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div>
          <Brand inverse />
          <p className="mt-5 max-w-md text-sm leading-6 text-muted-foreground">
            A clearer, more accessible way to report cybersecurity incidents by text or voice and follow their review.
          </p>
          <p className="mt-5 flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-success"><Activity className="size-3" /> Intake systems operational</p>
        </div>
        <div>
          <h2 className="text-sm font-semibold">Explore</h2>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            {links.slice(0, 4).map((link) => <li key={link.href}><Link className="hover:text-primary" href={link.href}>{link.label}</Link></li>)}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold">Get started</h2>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            <li><Link className="hover:text-primary" href="/register">Create an account</Link></li>
            <li><Link className="hover:text-primary" href="/login">Track a report</Link></li>
            <li><Link className="hover:text-primary" href="/contact">Contact us</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border px-4 pb-1 pt-4 text-center text-xs leading-5 text-muted-foreground">
        © {new Date().getUTCFullYear()} CyberXTalk. Do not use this service for immediate physical emergencies.
      </div>
    </footer>
  );
}

export function PublicSiteFrame({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="flex w-full flex-col overflow-x-clip bg-background"
      style={{ minHeight: "100svh" }}
    >
      <PublicHeader />
      <main className="flex-1">{children}</main>
      <PublicFooter />
    </div>
  );
}

export function PublicPage({
  eyebrow,
  title,
  description,
  image,
  imageAlt,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  image?: string;
  imageAlt?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className="flex w-full flex-col overflow-x-clip bg-background"
      style={{ minHeight: "100svh" }}
    >
      <PublicHeader />
      <main className="flex-1">
        <section className="overflow-hidden border-b border-border bg-card">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2 lg:px-8">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-primary">{eyebrow}</p>
              <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">{description}</p>
            </div>
            {image ? (
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
                <Image src={image} alt={imageAlt ?? ""} fill priority className="object-cover" sizes="(max-width: 1024px) 100vw, 50vw" />
                <div className="absolute inset-0 ring-1 ring-inset ring-black/10" />
              </div>
            ) : null}
          </div>
        </section>
        {children}
        <PublicCta />
      </main>
      <PublicFooter />
    </div>
  );
}

export function PublicCta() {
  return (
    <section className="cyber-grid border-y border-primary/25 bg-card px-4 py-14 text-foreground sm:px-6">
      <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-6 md:flex-row md:items-center">
        <div>
          <h2 className="text-2xl font-semibold">Ready to tell us what happened?</h2>
          <p className="mt-2 text-sm text-muted-foreground">Use text or a voice recording. You can save your report before submitting.</p>
        </div>
        <Link href="/report" className={cn(buttonVariants({ size: "lg" }), "shrink-0")}>
          Start a report <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

function Brand({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2 font-semibold", inverse && "text-foreground")}>
      <span className="relative grid size-9 place-items-center rounded-md border border-primary/60 bg-primary/10 text-primary shadow-[0_0_24px_rgb(6_182_212_/_0.18)]">
        <ShieldCheck className="size-5" aria-hidden="true" />
        <span className="absolute -right-0.5 -top-0.5 size-1.5 rounded-full bg-success" />
      </span>
      <span>CyberX<span className="text-primary">Talk</span></span>
    </Link>
  );
}
