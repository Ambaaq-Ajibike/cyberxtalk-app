import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowRight, AudioLines, Check, UserRoundCheck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PublicSiteFrame } from "@/features/public/public-shell";

export const metadata: Metadata = { title: "How it works" };

const steps = [
  { number: "01", label: "Tell us", title: "Use your words, not technical jargon.", body: "Write what happened or record up to five minutes of audio. We prompt you for the facts a reviewer actually needs.", note: "Text or voice", icon: AudioLines },
  { number: "02", label: "We organize", title: "Your account of the incident stays intact.", body: "Audio is transcribed. The system checks completeness, cyber relevance, likely category, severity, and urgency without replacing your original report.", note: "Original preserved", icon: Check },
  { number: "03", label: "A person reviews", title: "Automation does not make the final operational decision.", body: "Cyber-related and uncertain reports enter an administrator queue. If something important is missing, the reviewer can ask you directly.", note: "Human accountable", icon: UserRoundCheck },
] as const;

export default function HowItWorksPage() {
  return (
    <PublicSiteFrame>
      <section className="cyber-grid relative overflow-hidden border-b border-border bg-card px-4 py-20 text-foreground sm:px-6 sm:py-28">
        <div className="cyber-scan absolute inset-0" />
        <div className="relative mx-auto max-w-6xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-primary">Workflow / CXT-INTAKE-01</p>
          <div className="mt-5 grid gap-8 lg:grid-cols-[1.2fr_.8fr] lg:items-end">
            <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">Three stages.<br /><span className="text-primary">No guessing where it went.</span></h1>
            <p className="max-w-xl text-lg leading-8 text-muted-foreground">The process is deliberately short. You tell the story, the platform structures it, and a human administrator takes responsibility for the next decision.</p>
          </div>
          <ArrowDown className="mt-12 size-7 text-primary" aria-hidden="true" />
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        {steps.map(({ number, label, title, body, note, icon: Icon }) => (
          <article key={number} className="relative grid gap-6 border-l border-primary/30 pb-16 pl-8 last:pb-0 md:grid-cols-[8rem_1fr_12rem] md:gap-10 md:pl-12">
            <span className="absolute -left-4 top-0 grid size-8 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{number}</span>
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-primary">PHASE_{number} / {label}</p>
            <div><h2 className="text-2xl font-semibold sm:text-3xl">{title}</h2><p className="mt-4 max-w-2xl leading-7 text-muted-foreground">{body}</p></div>
            <div className="cyber-corners h-fit border border-secondary/40 bg-secondary/10 p-4 text-secondary-foreground"><Icon className="size-5 text-secondary" /><p className="mt-3 font-mono text-xs font-semibold uppercase tracking-wider">{note}</p></div>
          </article>
        ))}
      </section>
      <section className="border-y border-border bg-card px-4 py-16 sm:px-6">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[.8fr_1.2fr]">
          <div><p className="text-sm font-semibold text-primary">Before you begin</p><h2 className="mt-3 text-3xl font-semibold">The useful details are usually the simple ones.</h2></div>
          <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {["What happened", "When you noticed it", "What account or device was affected", "Whether money or data was lost", "Whether it is still happening", "What action you already took"].map((item) => <li key={item} className="border-b border-border pb-3 text-sm font-medium">{item}</li>)}
          </ul>
        </div>
      </section>
      <section className="px-4 py-16 text-center sm:px-6"><h2 className="text-3xl font-semibold">Ready when you are.</h2><Link href="/register" className={`${buttonVariants({ size: "lg" })} mt-6`}>Start a report <ArrowRight className="size-4" /></Link></section>
    </PublicSiteFrame>
  );
}
