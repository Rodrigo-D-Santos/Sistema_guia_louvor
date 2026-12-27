import type { Metadata } from "next";
import "./globals.css";
import { AppOffline } from "./_ui/offline";

export const metadata: Metadata = {
  title: { default: "LouvorApp", template: "%s · LouvorApp" },
  description: "Repertório, tons e cultos do ministério de louvor.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Poppins:wght@500;600;700&display=swap"
        />
        <meta name="theme-color" content="#4c1d95" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="icon" href="/icone.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icone-180.png" />
      </head>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <AppOffline />
        {children}
      </body>
    </html>
  );
}
