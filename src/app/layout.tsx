import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Host_Grotesk, Atkinson_Hyperlegible_Mono, Noto_Sans_Bengali } from "next/font/google";
import "frosted-ui/styles.css";
import "./globals.css";
import { Providers } from "./providers";

const host = Host_Grotesk({
  variable: "--font-host",
  subsets: ["latin"],
  display: "swap",
});

const mono = Atkinson_Hyperlegible_Mono({
  variable: "--font-atkinson-mono",
  subsets: ["latin"],
  display: "swap",
});

const bengali = Noto_Sans_Bengali({
  variable: "--font-bengali",
  subsets: ["bengali"],
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "AI Business Command Center — OQVIAN",
    template: "%s · AI Business Command Center",
  },
  description:
    "An autonomous AI workforce for Bangladeshi businesses: marketing, customer service, sales, voice and business intelligence in one command centre.",
  applicationName: "AI Business Command Center",
  authors: [{ name: "OQVIAN" }],
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#16181d" },
    { media: "(prefers-color-scheme: light)", color: "#f7f6f2" },
  ],
  width: "device-width",
  initialScale: 1,
};

const themeScript = `(function(){try{var s=localStorage.getItem('oqvian.theme')||'dark';var r=s==='system'?(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):s;document.documentElement.classList.toggle('dark',r==='dark');document.documentElement.dataset.theme=r;var l=localStorage.getItem('oqvian.locale');if(l==='bn')document.documentElement.lang='bn';}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${host.variable} ${mono.variable} ${bengali.variable}`}
    >
      <body className="min-h-dvh antialiased">
        <Script id="oqvian-theme-init" strategy="beforeInteractive">
          {themeScript}
        </Script>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
