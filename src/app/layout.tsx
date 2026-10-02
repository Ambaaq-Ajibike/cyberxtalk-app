import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AppProviders } from "@/providers/app-providers";
import "./globals.css";
import { getLocale, getMessages, getTranslations } from "@/i18n/server";
import { LocaleProvider } from "@/i18n/client";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  const locale = await getLocale();
  const title = `CyberXTalk | ${t("Secure cybersecurity incident reporting")}`;
  const description = t("Report cybersecurity incidents securely by text or voice and follow their review.");
  return {
    metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
    title: { default: title, template: "%s | CyberXTalk" },
    description,
    applicationName: "CyberXTalk",
    authors: [{ name: "CyberXTalk" }],
    creator: "CyberXTalk",
    publisher: "CyberXTalk",
    category: "Cybersecurity",
    keywords: ["cybersecurity incident reporting", "report cybercrime", "online fraud report", "phishing report", "account compromise", "data breach", "anonymous cyber report", "Nigeria cybersecurity"],
    alternates: { canonical: "/" },
    icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }], shortcut: "/icon.svg" },
    manifest: "/manifest.webmanifest",
    openGraph: { type: "website", locale: `${locale}_NG`, url: "/", siteName: "CyberXTalk", title, description,
      images: [{ url: "/images/cyber-operations.jpg", alt: t("Secure cybersecurity incident reporting") }] },
    twitter: { card: "summary_large_image", title, description, images: ["/images/cyber-operations.jpg"] },
    robots: { index: true, follow: true },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const messages = await getMessages(locale);
  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <LocaleProvider locale={locale} messages={messages}><AppProviders>{children}</AppProviders></LocaleProvider>
      </body>
    </html>
  );
}
