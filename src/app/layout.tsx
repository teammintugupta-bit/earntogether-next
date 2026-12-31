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
  themeColor: "#a23b2e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#f1e8d4] text-[#2a2319]">
        <Providers>
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="flex flex-col items-center gap-1.5 py-6 text-center text-xs text-[#6b5a3f]">
            <span>EarnTogether — real signups, backend, and points ledger. Demo partner offers, real tracking.</span>
            <span className="flex gap-3">
              <a href="/terms" className="hover:text-[#2a2319] hover:underline">Terms</a>
              <a href="/privacy" className="hover:text-[#2a2319] hover:underline">Privacy</a>
              <a href="/leaderboard" className="hover:text-[#2a2319] hover:underline">Leaderboard</a>
            </span>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
