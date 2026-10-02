import { getTranslations } from "@/i18n/server";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PublicSiteFrame } from "@/features/public/public-shell";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("About") };
}

export default async function AboutPage() {
  const t = await getTranslations();
  return (
    <PublicSiteFrame>
      <section className="cyber-grid px-4 pb-12 pt-16 sm:px-6 sm:pt-24">
        <div className="mx-auto max-w-7xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-primary">{t("Mission file / CXT-00")}</p>
          <h1 className="mt-6 max-w-5xl text-4xl font-semibold tracking-tight sm:text-6xl">{t("People should not need to understand the cyber-response system")}{" "}<span className="text-primary">{t("before they can ask it for help.")}</span></h1>
        </div>
      </section>
      <section className="mx-auto max-w-[90rem] px-4 sm:px-6">
        <div className="cyber-panel cyber-corners relative min-h-[28rem] overflow-hidden border border-primary/20 sm:min-h-[38rem]">
          <Image src="/images/team-collaboration.jpg" alt={t("A diverse technology team collaborating around a table")} fill priority className="object-cover" sizes="100vw" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-transparent" />
          <p className="absolute bottom-7 left-7 max-w-xl text-xl font-medium leading-8 text-white sm:bottom-10 sm:left-10 sm:text-2xl">{t("We are designing a bridge between the way people experience cyber harm and the way reviewers need to understand it.")}</p>
          <p className="absolute right-6 top-6 border border-primary/30 bg-background/80 px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-primary backdrop-blur">{t("Human-centered cyber response")}</p>
        </div>
      </section>
      <section className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[.7fr_1.3fr] lg:px-8">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-primary">{t("Problem statement / 01")}</p>
        <div><h2 className="text-3xl font-semibold">{t("The first obstacle is often not evidence. It is uncertainty.")}</h2><p className="mt-6 max-w-3xl text-lg leading-8 text-muted-foreground">{t("Which category applies? Which organization should hear it? Is the language technical enough? CyberXTalk removes those questions from the reporter’s first step. People provide the facts they know; the platform helps shape those facts for review.")}</p></div>
      </section>
      <section className="border-y border-border bg-secondary/10 px-4 py-20 sm:px-6">
        <div className="mx-auto grid max-w-7xl gap-6 md:grid-cols-3">
          {[["01", t("Accessible by design"), t("Text and voice create more than one path into the same process.")], ["02", t("Human responsibility"), t("AI assists with structure and triage; people remain accountable for operational decisions.")], ["03", t("Honest MVP scope"), t("Today, valid reports go to the internal admin dashboard. Agency onboarding comes later, through formal agreements.")]].map(([number, title, body]) => <article key={number} className="border-t-2 border-primary pt-5"><span className="text-sm font-semibold text-primary">{number}</span><h2 className="mt-8 text-2xl font-semibold">{title}</h2><p className="mt-3 leading-7 text-muted-foreground">{body}</p></article>)}
        </div>
      </section>
      <section className="px-4 py-16 text-center sm:px-6"><Link href="/how-it-works" className="inline-flex items-center gap-2 text-lg font-semibold text-primary">{t("See the reporting journey")}{" "}<ArrowUpRight className="size-5" /></Link></section>
    </PublicSiteFrame>
  );
}
