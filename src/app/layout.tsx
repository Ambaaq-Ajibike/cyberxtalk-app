import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AppProviders } from "@/providers/app-providers";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  title: {
    default: "CyberXTalk | Secure Cybersecurity Incident Reporting",
    template: "%s | CyberXTalk",
  },
  description:
    "Securely report cybersecurity incidents by text or voice, attach supporting evidence, and track the review of your submission.",
  applicationName: "CyberXTalk",
  authors: [{ name: "CyberXTalk" }],
  creator: "CyberXTalk",
  publisher: "CyberXTalk",
  category: "Cybersecurity",
  keywords: [
    "cybersecurity incident reporting",
    "report cybercrime",
    "online fraud report",
    "phishing report",
    "account compromise",
    "data breach",
    "anonymous cyber report",
    "Nigeria cybersecurity",
  ],
  alternates: { canonical: "/" },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    locale: "en_NG",
    url: "/",
    siteName: "CyberXTalk",
    title: "CyberXTalk | Secure Cybersecurity Incident Reporting",
    description: "Report cybersecurity incidents securely by text or voice and follow their review.",
    images: [
      {
        url: "/images/cyber-operations.jpg",
        alt: "CyberXTalk cybersecurity incident reporting operations",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "CyberXTalk | Secure Cybersecurity Incident Reporting",
    description: "Report cybersecurity incidents securely by text or voice and follow their review.",
    images: ["/images/cyber-operations.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
