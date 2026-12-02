import type { Metadata, Viewport } from "next";
import { Fraunces, Geist } from "next/font/google";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { Toaster } from "@/shared/ui/components/sonner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Journal", template: "%s · Journal" },
  description: "Hábitos, calendario e idiomas en un solo lugar.",
  applicationName: "Journal",
  appleWebApp: { capable: true, title: "Journal", statusBarStyle: "default" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfaf7" },
    { media: "(prefers-color-scheme: dark)", color: "#161412" },
  ],
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  await connection();

  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${fraunces.variable} h-full`}
    >
      <body className="min-h-full">
        {children}
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
