import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "LouvorApp", template: "%s · LouvorApp" },
  description: "Repertório, tons e cultos do ministério de louvor.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
