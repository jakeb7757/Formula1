import type { Metadata } from "next";
import type { ReactNode } from "react";

import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "F1Ref — Formula 1 Statistics, History & Reference",
    template: "%s | F1Ref",
  },
  description:
    "Basketball-Reference-style Formula 1 statistics from 1950 to present: drivers, constructors, lineages, teammate head-to-head, seasons, circuits, and race box scores.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <Header />
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
