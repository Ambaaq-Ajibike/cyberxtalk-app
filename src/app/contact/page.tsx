import { getTranslations } from "@/i18n/server";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PublicSiteFrame } from "@/features/public/public-shell";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("Contact") };
}

export default async function ContactPage() {
  const t = await getTranslations();
  return (
    <PublicSiteFrame>
      <section className="cyber-grid mx-auto grid max-w-none gap-12 border-b border-border px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[.85fr_1.15fr] lg:px-[max(2rem,calc((100vw-80rem)/2))]">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-primary">{t("Secure route selector / CXT-CONTACT")}</p>
          <h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-6xl">{t("Sensitive details deserve a secure route.")}</h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-muted-foreground">{t("Choose based on what you need to do. Incident information should never be sent through an ordinary general-enquiry channel.")}</p>
        </div>
        <div className="cyber-panel cyber-corners relative min-h-96 overflow-hidden border border-primary/20">
          <Image src="/images/reporter-phone.jpg" alt={t("A person using a laptop while holding a payment card")} fill priority className="object-cover" sizes="(max-width: 1024px) 100vw, 55vw" />
          <div className="absolute bottom-5 left-5 right-5 border-l-2 border-primary bg-card/95 p-5 shadow-xl backdrop-blur">
            <p className="flex items-center gap-2 text-sm font-semibold"><LockKeyhole className="size-4 text-primary" /> {" "}{t("Keep incident details inside the reporting portal.")}</p>
          </div>
        </div>
      </section>
      <section className="border-y border-border bg-card">
        <div className="mx-auto grid max-w-7xl md:grid-cols-3">
          <article className="group p-8 transition hover:bg-primary/[0.03] md:border-r md:border-border"><span className="font-mono text-xs font-semibold text-primary">{t("ROUTE_01 / SECURE")}</span><h2 className="mt-8 text-2xl font-semibold">{t("New incident")}</h2><p className="mt-3 min-h-20 leading-7 text-muted-foreground">{t("Create an account and use the guided text or voice reporting flow.")}</p><Link href="/register" className={`${buttonVariants()} mt-6`}>{t("Report securely")}{" "}<ArrowRight className="size-4" /></Link></article>
          <article className="group border-t border-border p-8 transition hover:bg-primary/[0.03] md:border-r md:border-t-0"><span className="font-mono text-xs font-semibold text-primary">{t("ROUTE_02 / AUTHENTICATED")}</span><h2 className="mt-8 text-2xl font-semibold">{t("Existing report")}</h2><p className="mt-3 min-h-20 leading-7 text-muted-foreground">{t("Sign in to check status or answer a question from an administrator.")}</p><Link href="/login" className={`${buttonVariants({ variant: "outline" })} mt-6`}>{t("Open my reports")}{" "}<ArrowRight className="size-4" /></Link></article>
          <article className="group border-t border-border p-8 transition hover:bg-muted/40 md:border-t-0"><span className="font-mono text-xs font-semibold text-muted-foreground">{t("ROUTE_03 / PENDING")}</span><h2 className="mt-8 text-2xl font-semibold">{t("General enquiry")}</h2><p className="mt-3 min-h-20 leading-7 text-muted-foreground">{t("The operational contact address will appear here when project ownership is formally confirmed.")}</p><p className="mt-6 font-mono text-xs font-semibold uppercase tracking-wider text-warning">{t("Channel pending")}</p></article>
        </div>
      </section>
      <section className="px-4 py-12 text-center text-sm text-muted-foreground sm:px-6">{t("For immediate danger to life or physical safety, contact the appropriate local emergency service.")}</section>
    </PublicSiteFrame>
  );
}
