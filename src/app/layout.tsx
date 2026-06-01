import type { Metadata, Viewport } from "next";

import { SessionGate } from "@/components/session-gate";

import "./globals.css";

export const metadata: Metadata = {
  title: "Second Brain",
  description: "Indexe seus textos e PDFs e converse com eles.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>
        <SessionGate>{children}</SessionGate>
      </body>
    </html>
  );
}
