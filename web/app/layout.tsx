import type { Metadata } from "next";
import { TeacherConversionTracker } from "@/components/traffic/TeacherConversionTracker";
import localFont from "next/font/local";
import Script from "next/script";
import { AppDiagnosticsInit } from "@/components/app-diagnostics/AppDiagnosticsInit";
import { TrafficArrivalPing } from "@/components/traffic/TrafficArrivalPing";
import { TeacherAnalytics } from "@/components/marketing/TeacherAnalytics";
import { SITE_NAME, SITE_URL } from "@/lib/seo/site";
import "./globals.css";

// Bundle the existing typeface so hosted builds do not depend on Google's CSS API.
const nunito = localFont({
  src: "./fonts/Nunito-Variable.ttf",
  variable: "--font-nunito",
  weight: "400 800",
  style: "normal",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description: "Interactive English learning for kids — lessons, activities, and teaching tools.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${nunito.variable} h-full`}>
      <head>
        <Script src="/api/runtime-config" strategy="beforeInteractive" />
      </head>
      <body className="min-h-full font-sans antialiased">
        <AppDiagnosticsInit />
        <TrafficArrivalPing />
        <TeacherConversionTracker />
        <TeacherAnalytics />
        {children}
      </body>
    </html>
  );
}
