import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CircleHelp } from "lucide-react";
import { PublicSiteFrame } from "@/features/public/public-shell";

export const metadata: Metadata = { title: "Frequently asked questions" };

const groups = [
  { title: "Before reporting", items: [
    ["What incidents can I report?", "Phishing, account compromise, malware, ransomware, online financial fraud, identity theft, cyberstalking, data breaches, SIM swap abuse, vulnerability reports, denial-of-service attacks, and website defacement are all within the intended scope."],
    ["What if I am not sure it is cyber-related?", "Submit the facts you know. Uncertain reports go to an administrator. If the system believes it is out of scope, you receive an explanation and may request human review."],
    ["What information should I prepare?", "What happened, when you noticed it, the account, device, platform, or system involved, the impact, whether it is ongoing, and what action you already took."],
  ]},
  { title: "Voice and processing", items: [
    ["Can I report by voice?", "Yes. Record or upload between three seconds and five minutes of audio. It is transcribed before relevance and classification processing."],
    ["Does AI decide what happens to my report?", "No. AI assists with transcription, translation, relevance, and classification. Operational decisions remain with administrators."],
  ]},
  { title: "After submission", items: [
    ["Will it automatically go to an agency?", "No. Agency onboarding and automatic external routing are not part of this MVP. Valid reports currently enter the internal administrator dashboard."],
    ["Can a reviewer ask me a question?", "Yes. The report may show that more information is needed. You can answer securely from its detail page."],
    ["Is this an emergency service?", "No. If there is immediate danger to life or physical safety, contact the appropriate local emergency service."],
  ]},
] as const;

export default function FaqPage() {
  return (
    <PublicSiteFrame>
      <section className="cyber-grid relative overflow-hidden border-b border-border bg-card px-4 py-16 sm:px-6 sm:py-24">
        <div className="cyber-scan absolute inset-0" />
        <div className="relative mx-auto max-w-6xl">
          <CircleHelp className="size-9 text-primary" />
          <p className="mt-6 font-mono text-xs uppercase tracking-[0.2em] text-primary">Knowledge base / Reporter assistance</p>
          <h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-tight sm:text-6xl">Questions are part of reporting—not a reason to stop.</h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">Start here if you are unsure what counts, what to include, or what happens next.</p>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="space-y-16">
          {groups.map((group, groupIndex) => (
            <section key={group.title} className="grid gap-8 md:grid-cols-[14rem_1fr]">
              <div><span className="font-mono text-xs font-semibold text-primary">KB_0{groupIndex + 1}</span><h2 className="mt-2 text-xl font-semibold">{group.title}</h2></div>
              <div className="divide-y divide-border border-t border-border">
                {group.items.map(([question, answer]) => (
                  <details key={question} className="group border-l border-transparent py-6 pl-4 transition open:border-primary open:bg-primary/[0.03]">
                    <summary className="flex cursor-pointer list-none items-start justify-between gap-6 text-lg font-semibold"><span>{question}</span><span className="text-2xl font-light text-primary transition group-open:rotate-45">+</span></summary>
                    <p className="mt-4 max-w-3xl leading-7 text-muted-foreground">{answer}</p>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>
      </section>
      <section className="border-y border-border bg-card px-4 py-14 text-foreground sm:px-6"><div className="mx-auto flex max-w-6xl flex-col justify-between gap-5 sm:flex-row sm:items-center"><div><h2 className="text-2xl font-semibold">Still unsure?</h2><p className="mt-2 text-muted-foreground">You do not need to choose the technical category yourself.</p></div><Link href="/register" className="inline-flex items-center gap-2 font-semibold text-primary">Tell us what happened <ArrowRight className="size-4" /></Link></div></section>
    </PublicSiteFrame>
  );
}
