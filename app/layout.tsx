import type { Metadata, Viewport } from "next";
import { Noto_Sans_KR } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { ViewProvider } from "@/components/view-context";

const notoSansKr = Noto_Sans_KR({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-noto-sans-kr",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SEOLGIL | 설길",
  description: "가로등 아래서만 유독 환하게 내리던 눈 — 설길 첫 번째 에디션 ‘첫눈’ 스노우볼",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#000000",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ko"
      data-intro="playing"
      className={`${notoSansKr.variable} h-[100dvh] overflow-hidden`}
      suppressHydrationWarning
    >
      <body className="h-[100dvh] overflow-hidden bg-[var(--background)] text-[var(--foreground)]">
        <noscript>
          <style>{`html[data-intro] .site-header{opacity:1!important;pointer-events:auto!important}.hero-line{opacity:1!important;transform:none!important;filter:none!important}`}</style>
        </noscript>
        <ViewProvider>
          <SiteHeader />
          <main className="h-[100dvh] w-full overflow-hidden">{children}</main>
        </ViewProvider>
      </body>
    </html>
  );
}
