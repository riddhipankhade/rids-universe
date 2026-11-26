import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import UniverseShell from "@/components/UniverseShell";
import "./globals.css";

const barlow = Barlow({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500"],
  variable: "--font-barlow",
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-barlow-condensed",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Rid's Universe",
    template: "%s · Rid's Universe",
  },
  description:
    "The personal universe of Riddhi Pankhade — past, present and future. Explore The Archive, The Lab and The Observatory.",
};

export const viewport: Viewport = {
  themeColor: "#02040a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${barlow.variable} ${barlowCondensed.variable}`}>
      <body>
        <UniverseShell>{children}</UniverseShell>
      </body>
    </html>
  );
}
