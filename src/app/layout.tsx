import type { Metadata, Viewport } from "next";
import { Geist_Mono, Reenie_Beanie } from "next/font/google";
import { preload } from "react-dom";
import { ClickSound } from "@/components/ClickSound";
import { Mascot } from "@/components/Mascot";
import { OwnerHeartbeat } from "@/components/OwnerHeartbeat";
import { profile } from "@/data/site";
import "./globals.css";

// Everything on the site is written in one hand. Its letters are small for their size, so all of it is set large and
// close. It comes in one weight: what matters more is gone over once more, with a thin stroke.
const hand = Reenie_Beanie({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-hand",
  display: "block",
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
  // The sand behind the largest words, so it is there as soon as they are.
  for (const name of ["sand-l", "sand-end"]) preload(`/desert/${name}.webp`, { as: "image" });
  return (
    <html lang="en" className={`${hand.variable} ${mono.variable}`}>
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
