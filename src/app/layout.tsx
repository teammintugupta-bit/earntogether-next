import type { Metadata, Viewport } from "next";
import "./globals.css";
import Providers from "@/components/providers";
import Navbar from "@/components/navbar";

export const metadata: Metadata = {
  title: "EarnTogether — Refer & Earn from Home",
  description: "Pick a partner offer, share your link, and earn redeemable points every time someone joins through it.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "EarnTogether",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#d1692f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#faf8f5] text-[#231f1a]">
        <Providers>
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="py-6 text-center text-xs text-[#6b6459]">
            EarnTogether — real signups, backend, and points ledger. Demo partner offers, real tracking.
          </footer>
        </Providers>
      </body>
    </html>
  );
}
