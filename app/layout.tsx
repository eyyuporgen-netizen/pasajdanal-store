import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://pasajdanal.com"),
  title: {
    default:
      "PASAJDANAL | Yapay Zeka Destekli Küresel E-Ticaret Platformu — PASAJDANAL LLC (USA)",
    template:
      "%s | PASAJDANAL — Yapay Zeka Destekli E-Ticaret (PASAJDANAL LLC USA)",
  },
  description:
    "PASAJDANAL LLC (USA) bünyesinde faaliyet gösteren yapay zeka destekli küresel e-ticaret platformu. Türkiye ve tüm dünyaya hızlı ve güvenli ürün kataloğu.",
  keywords: [
    "pasajdanal",
    "PASAJDANAL LLC",
    "PASAJDANAL LLC USA",
    "yapay zeka destekli e-ticaret",
    "AI e-commerce platform",
    "global online store",
    "pasajdanal.com",
  ],
  openGraph: {
    type: "website",
    locale: "tr_TR",
    alternateLocale: ["en_US", "de_DE", "ar_AE"],
    url: "https://pasajdanal.com",
    siteName: "PASAJDANAL",
    title:
      "PASAJDANAL | Yapay Zeka Destekli Küresel E-Ticaret Platformu — PASAJDANAL LLC (USA)",
    description:
      "PASAJDANAL LLC (USA) güvencesiyle yapay zeka destekli küresel e-ticaret deneyimi.",
  },
  twitter: {
    card: "summary_large_image",
    title: "PASAJDANAL | PASAJDANAL LLC (USA)",
    description:
      "Yapay zeka destekli küresel e-ticaret platformu — pasajdanal.com",
  },
  alternates: {
    canonical: "https://pasajdanal.com",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body className="antialiased bg-[#F8FAFC] text-slate-900">{children}</body>
    </html>
  );
}
