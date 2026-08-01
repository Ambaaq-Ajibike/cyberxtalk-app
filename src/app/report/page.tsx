import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { AnonymousReportForm } from "@/features/reports/anonymous-report-form";
import { PublicSiteFrame } from "@/features/public/public-shell";

export const metadata: Metadata = { title: "Submit an anonymous report" };

export default function AnonymousReportPage() {
  return (
    <PublicSiteFrame>
      <section className="cyber-grid border-b border-border px-4 py-12 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">No account required</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">Submit an anonymous incident report</h1>
          <p className="mt-5 text-base leading-7 text-muted-foreground">Share the information needed for review without creating an account or signing in.</p>
        </div>
      </section>
      <section className="px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto max-w-3xl">
          <Card className="p-5 sm:p-8"><AnonymousReportForm /></Card>
          <p className="mt-5 text-center text-sm text-muted-foreground">Want to save drafts and track progress? <Link href="/register" className="font-semibold text-primary hover:underline">Create an account instead</Link>.</p>
        </div>
      </section>
    </PublicSiteFrame>
  );
}
