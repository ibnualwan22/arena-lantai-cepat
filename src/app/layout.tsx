import type { Metadata } from "next";
import { Noto_Naskh_Arabic, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
});

const notoArabic = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  weight: ["500", "700"],
  variable: "--font-noto-arabic",
});

export const metadata: Metadata = {
  title: "Markaz Arabiyah CMS — Pusat Materi Roblox & Mufrodatuna",
  description:
    "Pusat kendali Super Admin untuk mengelola Program terhubung SIAKAD, Bank Mufrodat & Ta'birot bersama, Game Roblox, dan Game Web Mufrodatuna.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${plusJakarta.variable} ${notoArabic.variable}`}>
      <body className="min-h-screen antialiased bg-slate-950 text-slate-100 selection:bg-amber-400/30 selection:text-amber-200">
        {children}
      </body>
    </html>
  );
}
