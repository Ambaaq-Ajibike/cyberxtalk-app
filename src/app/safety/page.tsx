import { getTranslations } from "@/i18n/server";
import type { Metadata } from "next";
import Image from "next/image";
import { Check, EyeOff, Fingerprint, KeyRound, TriangleAlert } from "lucide-react";
import { PublicSiteFrame } from "@/features/public/public-shell";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("Safety and privacy") };
}

export default async function SafetyPage() {
  const t = await getTranslations();
  return (
    <PublicSiteFrame>
      <section className="mx-auto grid max-w-7xl gap-0 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-2 lg:px-8">
        <div className="cyber-grid cyber-corners flex flex-col justify-center border border-primary/20 bg-card p-8 text-foreground sm:p-12">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-primary">{t("Security protocol / Reporter boundary")}</p>
          <h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">{t("Share the incident.")}<br />{t("Keep the secrets.")}</h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-muted-foreground">{t("A useful report explains the event and its impact. It never needs the credential that unlocks your account.")}</p>
        </div>
        <div className="cyber-panel relative min-h-96 overflow-hidden border-y border-r border-border">
          <Image src="/images/cyber-operations.jpg" alt={t("Cybersecurity operations workspace")} fill priority className="object-cover" sizes="(max-width: 1024px) 100vw, 50vw" />
          <div className="cyber-scan absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent" />
          <div className="absolute bottom-5 left-5 border border-success/30 bg-background/90 px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-success">{t("Access controls active")}</div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[.65fr_1.35fr] lg:px-8">
        <div className="lg:sticky lg:top-28 lg:h-fit">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-primary">{t("Control matrix / 04 boundaries")}</p>
          <h2 className="mt-3 text-3xl font-semibold">{t("What the platform protects—and what you control.")}</h2>
        </div>
        <div className="divide-y divide-border border-y border-border">
          {[
            { icon: Fingerprint, title: t("Your account"), body: t("Verified email, strong passwords, secure cookies, rate limits, and revocable sessions reduce unauthorized access.") },
            { icon: EyeOff, title: t("Who sees what"), body: t("Account details and internal notes are private. Archived report contents, attachments, and status history are publicly accessible.") },
            { icon: KeyRound, title: t("Your evidence"), body: t("Uploads use signed authorization. Supporting files remain unavailable until the required safety checks are complete.") },
            { icon: Check, title: t("Every material action"), body: t("Status changes and administrative decisions are recorded so the history does not depend on memory.") },
          ].map(({ icon: Icon, title, body }) => (
            <article key={title} className="grid gap-4 py-8 transition hover:bg-primary/[0.03] sm:grid-cols-[3rem_1fr] sm:px-4">
              <Icon className="size-6 text-primary" aria-hidden="true" />
              <div><h3 className="text-xl font-semibold">{title}</h3><p className="mt-2 leading-7 text-muted-foreground">{body}</p></div>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-warning/25 bg-warning/10 px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <TriangleAlert className="size-8 text-warning" />
          <div className="mt-5 grid gap-6 md:grid-cols-[.8fr_1.2fr]">
            <h2 className="text-3xl font-semibold text-warning">{t("These never belong in a report.")}</h2>
            <div className="grid grid-cols-2 gap-3 text-sm font-semibold text-foreground sm:grid-cols-3">
              {[t("Passwords"), t("PINs"), t("One-time codes"), t("Recovery phrases"), t("Private keys"), t("Card security codes")].map((item) => <span key={item} className="border-b border-warning/30 pb-3">{item}</span>)}
            </div>
          </div>
        </div>
      </section>
    </PublicSiteFrame>
  );
}
