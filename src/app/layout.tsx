import type { Metadata } from "next";
import { Orbitron } from "next/font/google";
import "./globals.css";

import { ThemeProvider } from "@/components/theme-provider";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SpaceCanvas } from "@/components/background/SpaceCanvas";
import { AnalyticsProvider } from "@/components/analytics-provider";

const orbitron = Orbitron({
  variable: "--font-orbitron",
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://edcube.edcube.workers.dev";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "EdCube | Amazing Free Games",
    template: "EdCube | %s",
  },
  description:
    "Your ultimate destination for gaming. Play unlimited free online browser games including 1v1.lol, Slope, Retro Bowl, Subway Surfers, and more on EdCube!",
  keywords: [
    "EdCube",
    "free online games",
    "browser games",
    "html5 games",
    "arcade games",
    "play free games online",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "EdCube | Amazing Free Games",
    description:
      "Your ultimate destination for gaming. Play unlimited free online browser games on EdCube!",
    url: "/",
    siteName: "EdCube",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/logo.jpg",
        alt: "EdCube Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "EdCube | Amazing Free Games",
    description:
      "Your ultimate destination for gaming. Play unlimited free online browser games on EdCube!",
    images: ["/logo.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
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
      className={`${orbitron.variable} dark h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <link rel="icon" href="/logo.jpg" type="image/jpeg" />
      </head>
      <body
        className="min-h-screen font-heading antialiased flex flex-col overflow-x-hidden"
        style={{ background: "linear-gradient(135deg, #1a0a2a, #0a0a1a, #05010a)" }}
        suppressHydrationWarning
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          forcedTheme="dark"
          disableTransitionOnChange
        >
          <SpaceCanvas />
          <AnalyticsProvider />
          <Header />
          <main className="flex-1 relative z-10">{children}</main>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}
