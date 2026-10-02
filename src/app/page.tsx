import { getTranslations } from "@/i18n/server";
import Image from "next/image";
import Link from "next/link";
import { Activity, ArrowRight, AudioLines, CheckCircle2, FileSearch, Languages, RadioTower, ShieldCheck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PublicSiteFrame } from "@/features/public/public-shell";
import { cn } from "@/lib/utils";

export default async function HomePage() {
  const t = await getTranslations();
  return (
    <PublicSiteFrame>
        <section className="cyber-grid relative overflow-hidden border-b border-border bg-card text-foreground">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_20%,rgba(6,182,212,.18),transparent_38%)]" />
          <div className="cyber-scan pointer-events-none absolute inset-0" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.05fr_.95fr] lg:px-8">
            <div>
              <div className="inline-flex items-center gap-2 border border-primary/30 bg-primary/10 px-3 py-1.5 font-mono text-xs uppercase tracking-wider text-primary">
                <RadioTower className="size-4" aria-hidden="true" /> {" "}{t("Public cyber incident intake")}{" "}</div>
              <h1 className="mt-6 max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
                {t("Your cyber incident deserves to be heard clearly.")}{" "}</h1>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">
                {t("Report fraud, account compromise, harassment, malware, data exposure, and other cyber incidents using text or voice. CyberXTalk organizes the details and places valid reports before a human administrator.")}{" "}</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/report" className={cn(buttonVariants({ size: "lg" }))}>{t("Report an incident")}{" "}<ArrowRight className="size-4" /></Link>
                <Link href="/how-it-works" className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>{t("See how it works")}</Link>
              </div>
              <p className="mt-5 text-xs text-muted-foreground">{t("Do not share passwords, PINs, one-time passwords, recovery phrases, or private keys.")}</p>
            </div>
            <div className="relative">
              <div className="cyber-panel cyber-corners relative aspect-[4/3] overflow-hidden border border-primary/25 p-2">
                <div className="relative size-full overflow-hidden">
                <Image src="/images/reporter-phone.jpg" alt={t("A person using a payment card and laptop to illustrate reporting online fraud")} fill priority className="object-cover" sizes="(max-width: 1024px) 100vw, 46vw" />
                <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent" />
                <div className="absolute left-4 top-4 flex items-center gap-2 border border-success/30 bg-background/85 px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-success backdrop-blur"><Activity className="size-3" /> {" "}{t("Secure session ready")}</div>
                <div className="absolute bottom-4 right-4 border border-primary/25 bg-background/90 p-3 font-mono text-[10px] leading-5 text-muted-foreground backdrop-blur">
                  <p><span className="text-primary">{t("CHANNEL")}</span> {" "}{t("TEXT / VOICE")}</p>
                  <p><span className="text-primary">{t("MAX AUDIO")}</span> 05:00</p>
                  <p><span className="text-primary">{t("REVIEW")}</span> {" "}{t("HUMAN VERIFIED")}</p>
                </div>
                </div>
              </div>
              <div className="absolute -bottom-5 left-4 right-4 border-l-2 border-primary bg-card p-4 text-foreground shadow-xl sm:left-8 sm:right-auto sm:w-80">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">{t("You stay informed")}</p>
                <p className="mt-1 text-sm font-medium">{t("Track review status and respond when more information is needed.")}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-primary">{t("01 / Intake capabilities")}</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">{t("A simpler path from incident to review")}</h2>
            <p className="mt-4 text-muted-foreground">{t("You should not need to know the correct technical label or agency before asking for help.")}</p>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              { icon: AudioLines, title: t("Tell it your way"), body: t("Write a detailed report or record up to five minutes of audio in your browser.") },
              { icon: Languages, title: t("Language-aware processing"), body: t("Voice can be transcribed, and reports can be normalized or translated for consistent review.") },
              { icon: FileSearch, title: t("Human review"), body: t("Automated processing assists with relevance and classification; administrators make operational decisions.") },
            ].map(({ icon: Icon, title, body }) => (
              <article key={title} className="cyber-panel group border border-border bg-card p-6 transition hover:-translate-y-1 hover:border-primary/50">
                <div className="grid size-11 place-items-center border border-primary/30 bg-primary/10 text-primary"><Icon className="size-5" aria-hidden="true" /></div>
                <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="bg-card py-20">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
              <Image src="/images/cyber-operations.jpg" alt={t("Cybersecurity operations screens used for technical incident analysis")} fill className="object-cover" sizes="(max-width: 1024px) 100vw, 50vw" />
            </div>
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-primary">{t("02 / Threat coverage")}</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight">{t("From suspicious messages to serious system compromise")}</h2>
              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                {[t("Phishing and social engineering"), t("Account compromise"), t("Online financial fraud"), t("Identity theft or impersonation"), t("Cyberstalking and threats"), t("Malware or ransomware"), t("Data breaches and privacy incidents"), t("SIM swap or telecom abuse")].map((item) => (
                  <div key={item} className="flex gap-3 border-l border-primary/40 bg-muted/70 p-3 text-sm"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />{item}</div>
                ))}
              </div>
              <Link href="/faq" className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-primary">{t("Not sure if yours qualifies? Read the FAQs")}{" "}<ArrowRight className="size-4" /></Link>
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[.8fr_1.2fr] lg:px-8">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-primary">{t("03 / Evidence quality")}</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight">{t("Share facts that help a reviewer understand what happened.")}</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[t("What happened and when you noticed it"), t("The account, device, platform, or system affected"), t("Whether it is still happening and how it affected you"), t("Money or data lost and actions you already took")].map((item, index) => (
              <div key={item} className="cyber-corners border border-border bg-card p-5">
                <span className="font-mono text-xs font-semibold text-primary">{t("FIELD_0")}{index + 1}</span>
                <p className="mt-2 text-sm font-medium leading-6">{item}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="cyber-grid border-y border-primary/25 bg-card px-4 py-14 text-foreground sm:px-6">
          <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div><p className="font-mono text-xs uppercase tracking-[0.2em] text-success">{t("Channel available")}</p><h2 className="mt-2 text-2xl font-semibold">{t("Report clearly. Follow what happens next.")}</h2><p className="mt-2 text-sm text-muted-foreground">{t("Create a secure account to submit and track your incident.")}</p></div>
            <Link href="/register" className={cn(buttonVariants({ size: "lg" }))}>{t("Start secure intake")}{" "}<ShieldCheck className="size-4" /></Link>
          </div>
        </section>
    </PublicSiteFrame>
  );
}
