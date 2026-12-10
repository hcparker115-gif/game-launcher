import type { Metadata, Viewport } from "next";
import { Cinzel, IBM_Plex_Mono, Inter } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";

const cinzel = Cinzel({ variable: "--font-cinzel", subsets: ["latin"], weight: ["600", "700"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "500"] });

// Public address; AUTH_URL overrides it locally (http://localhost:3000).
const siteUrl = process.env.AUTH_URL ?? "https://thereef.games";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "The Reef", template: "%s · The Reef" },
  description: "The Pod's arcade for AI-made games and the teams building them.",
  applicationName: "The Reef",
  openGraph: { siteName: "The Reef", type: "website", url: siteUrl, images: [{ url: "/art/hero-last-lantern-1920.webp", width: 1920, height: 1080 }] },
};

export const viewport: Viewport = { themeColor: "#090e17", colorScheme: "dark" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // "Pause art" is remembered in a cookie so the first paint already respects it.
  const paused = (await cookies()).get("art")?.value === "paused";
  return (
    <html lang="en" data-paused={paused ? "" : undefined} className={`${cinzel.variable} ${inter.variable} ${plexMono.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
