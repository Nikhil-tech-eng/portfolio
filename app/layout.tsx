import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import profile from "@/data/profile.json";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(profile.siteUrl),
  title: `${profile.name} — ${profile.role}`,
  description: profile.shortBio,
  icons: { icon: profile.avatar, apple: profile.avatar },
  openGraph: {
    title: `${profile.name} — ${profile.role}`,
    description: profile.shortBio,
    images: [{ url: profile.avatar, alt: profile.name }],
    type: "website",
  },
  twitter: {
    card: "summary",
    title: `${profile.name} — ${profile.role}`,
    description: profile.shortBio,
    images: [profile.avatar],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={GeistSans.variable}>{children}</body>
    </html>
  );
}
