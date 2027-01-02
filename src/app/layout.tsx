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
  themeColor: "#0e7a52",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#f7f0dd] text-[#15281f]">
        <div className="ledger-ribbon h-[3px] w-full" aria-hidden="true" />
        <Providers>
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="mt-8 border-t border-[#e6d7ae]/70 py-7">
            <div className="mx-auto flex max-w-5xl flex-col items-center gap-2 px-5 text-center text-xs text-[#55614f]">
              <span className="font-ledger text-sm font-semibold text-[#15281f]">EarnTogether</span>
              <span>Refer friends, track conversions, earn real payouts.</span>
              <span className="mt-1 flex gap-4">
                <a href="/terms" className="transition-colors hover:text-[#0e7a52] hover:underline">Terms</a>
                <a href="/privacy" className="transition-colors hover:text-[#0e7a52] hover:underline">Privacy</a>
                <a href="/leaderboard" className="transition-colors hover:text-[#0e7a52] hover:underline">Leaderboard</a>
              </span>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
