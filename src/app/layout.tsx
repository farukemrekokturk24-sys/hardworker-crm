import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Inter, Manrope } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";
import { siteUrl } from "@/lib/env";
import { DEFAULT_LOCALE, LOCALE_HTML_LANG, dirOf, isLocale } from "@/lib/i18n";

const display = Plus_Jakarta_Sans({
  variable: "--font-display",
  subsets: ["latin", "latin-ext"],
  display: "swap",
  weight: ["600", "700", "800"],
});

const sans = Inter({
  variable: "--font-sans",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

// İri, ince ve sıkışık site başlıkları için ayrı grotesk.
const siteDisplay = Manrope({
  variable: "--font-hw",
  subsets: ["latin", "latin-ext"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "Hardworker Construction — Kıbrıs'ta Satılık Daire Projeleri",
    template: "%s | Hardworker Construction",
  },
  description:
    "Kuzey Kıbrıs Gazimağusa'da modern yaşam projeleri. Luxera Salamis, Sunrise Platinium ve Diamond projelerinde satılık daireler, kat planları ve ödeme planları.",
  keywords: [
    "Kıbrıs satılık daire", "KKTC emlak", "Gazimağusa daire",
    "Luxera Salamis", "Sunrise Platinium", "Kıbrıs yatırım",
  ],
  openGraph: {
    type: "website",
    locale: "tr_TR",
    siteName: "Hardworker Construction",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#126fb2",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Dil bilgisini middleware başlığa yazar; <html lang/dir> buradan doğar.
  const h = await headers();
  const ham = h.get("x-hw-locale");
  const locale = isLocale(ham) ? ham : DEFAULT_LOCALE;

  return (
    <html lang={LOCALE_HTML_LANG[locale]} dir={dirOf(locale)} suppressHydrationWarning>
      <body
        className={`${display.variable} ${sans.variable} ${siteDisplay.variable} antialiased`}
        style={
          {
            "--font-display-stack": `var(--font-display), ui-sans-serif, system-ui, sans-serif`,
            "--font-sans-stack": `var(--font-sans), ui-sans-serif, system-ui, sans-serif`,
            "--hw-font": `var(--font-hw)`,
          } as React.CSSProperties
        }
      >
        {children}
      </body>
    </html>
  );
}
