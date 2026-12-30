import type { Metadata, Viewport } from "next";
import { Geist_Mono, Host_Grotesk } from "next/font/google";
import { ClickSound } from "@/components/ClickSound";
import { Mascot } from "@/components/Mascot";
import { OwnerHeartbeat } from "@/components/OwnerHeartbeat";
import { profile } from "@/data/site";
import "./globals.css";

// Everything that is written on the site.
const grotesk = Host_Grotesk({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-grotesk",
  display: "swap",
});

// Code in a post. Only fetched where there is some.
const mono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
  preload: false,
});

// J, the footballer mascot, is switched off for now. His code stays in components/Mascot.tsx; set this back to
// true to bring him back.
const SHOW_MASCOT = false;

// The picture shown with a shared link is opengraph-image.jpg, beside this file.
export const metadata: Metadata = {
  metadataBase: new URL("https://www.johng.website"),
  title: {
    default: `${profile.name} – Portfolio`,
    template: `%s – ${profile.name}`,
  },
  authors: [{ name: profile.name }],
  openGraph: { type: "website", siteName: profile.name },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${grotesk.variable} ${mono.variable}`}>
      <body className="min-h-screen bg-background text-foreground">
        <ClickSound />
        <OwnerHeartbeat />
        <div id="site" className="bg-background">
          {children}
        </div>
        {SHOW_MASCOT && <Mascot />}
      </body>
    </html>
  );
}
