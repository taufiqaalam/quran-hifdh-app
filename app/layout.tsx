import type { Metadata } from "next";
import { Amiri, Inter } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import ClientLayout from "./client-layout";
import { AuthProvider } from "@/lib/supabase/auth-context";

const amiri = Amiri({
  weight: ["400", "700"],
  subsets: ["arabic"],
  variable: "--font-amiri",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const indoPak = localFont({
  src: "./fonts/indopak-nastaleeq-v4.2.1.woff2",
  variable: "--font-indopak",
  display: "swap",
  fallback: ["Noto Nastaliq Urdu", "serif"],
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: "Quran Learning App — Hifdh Tracker",
  description: "Memorise the Quran with voice verification and AI feedback",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${amiri.variable} ${inter.variable} ${indoPak.variable}`}>
      <body>
        <AuthProvider>
          <ClientLayout>{children}</ClientLayout>
        </AuthProvider>
      </body>
    </html>
  );
}
