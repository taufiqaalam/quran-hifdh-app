import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import ClientLayout from "./client-layout";
import { AuthProvider } from "@/lib/supabase/auth-context";

const indoPak = localFont({
  src: "./fonts/indopak-nastaleeq-v4.2.1.woff2",
  variable: "--font-indopak",
  display: "swap",
  fallback: ["Noto Nastaliq Urdu", "serif"],
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: "AyahNest — Listen. Recite. Remember.",
  description:
    "Read and listen to the Qur’an, practise your recitation, and receive clear text-based feedback with Noor by your side.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={indoPak.variable}>
      <head>
        <meta name="google" content="notranslate" />
      </head>
      <body>
        <AuthProvider>
          <ClientLayout>{children}</ClientLayout>
        </AuthProvider>
      </body>
    </html>
  );
}
