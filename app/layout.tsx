import type { Metadata } from "next";
import { Amiri, Inter } from "next/font/google";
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

export const metadata: Metadata = {
  title: "Quran Learning App — Hifdh Tracker",
  description: "Memorise the Quran with voice verification and AI feedback",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${amiri.variable} ${inter.variable}`}>
      <body>
        <AuthProvider>
          <ClientLayout>{children}</ClientLayout>
        </AuthProvider>
      </body>
    </html>
  );
}
