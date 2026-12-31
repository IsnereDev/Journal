import type { Metadata, Viewport } from "next";
import { Fraunces, Geist } from "next/font/google";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { getBackground, getDayPeriod } from "@/modules/identity";
import { Toaster } from "@/shared/ui/components/sonner";
import { THEME_COLORS } from "@/shared/ui/theme";
import { ThemeClock } from "@/shared/ui/theme-clock";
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

export async function generateViewport(): Promise<Viewport> {
  return {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
    themeColor: THEME_COLORS[await getDayPeriod()],
  };
}

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  await connection();
  const [period, background] = await Promise.all([
    getDayPeriod(),
    getBackground(),
  ]);

  return (
    <html
      lang="es"
      data-theme={period}
      data-background={background}
      suppressHydrationWarning
      className={`${geistSans.variable} ${fraunces.variable} h-full`}
    >
      <body className="min-h-full">
        {children}
        <Toaster position="top-center" />
        <ThemeClock />
      </body>
    </html>
  );
}
