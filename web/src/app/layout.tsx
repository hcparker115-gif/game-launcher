import type { Metadata } from "next";
import { Barlow_Condensed, DM_Sans, IBM_Plex_Mono } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";

const barlow = Barlow_Condensed({ variable: "--font-barlow", subsets: ["latin"], weight: ["600", "700"] });
const dmSans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"] });
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "500"] });

// Public address; AUTH_URL overrides it locally (http://localhost:3000).
const siteUrl = process.env.AUTH_URL ?? "https://thereef.games";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "The Reef", template: "%s · The Reef" },
  description: "The Pod's arcade for AI-made games and the teams building them.",
  applicationName: "The Reef",
  openGraph: { siteName: "The Reef", type: "website", url: siteUrl },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const theme = (await cookies()).get("theme")?.value === "light" ? "light" : "dark";
  return (
    <html lang="en" data-theme={theme} className={`${barlow.variable} ${dmSans.variable} ${plexMono.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
