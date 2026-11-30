import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import {
  Cinzel,
  Cinzel_Decorative,
  Cormorant_Garamond,
  Noto_Serif_Telugu
} from "next/font/google";
import "./globals.css";

const script = localFont({
  src: "./fonts/Tangerine-Regular.ttf",
  display: "swap",
  variable: "--font-script",
  weight: "400"
});

const display = Cinzel_Decorative({
  subsets: ["latin"],
  weight: ["400", "700", "900"],
  display: "swap",
  variable: "--font-display"
});

const label = Cinzel({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-label"
});

const body = Cormorant_Garamond({
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-body"
});

const telugu = Noto_Serif_Telugu({
  subsets: ["telugu"],
  display: "swap",
  variable: "--font-telugu"
});

// Absolute URLs are required for the WhatsApp/OG link preview image. Set
// NEXT_PUBLIC_SITE_URL to the deployed origin so the photograph resolves.
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://rithwikandkalyani.com";

const storyTitle = "Rithwik & Kalyani | Our wedding story";
const storyDescription =
  "The photographs and films from our celebrations, from the engagement to the reception. Thank you for being part of them.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: storyTitle,
  description: storyDescription,
  // Personal photographs and album links: reachable from the QR code, not from
  // a search engine.
  robots: { index: false, follow: false },
  openGraph: {
    title: storyTitle,
    description: storyDescription,
    type: "website",
    images: [
      {
        // JPEG on purpose: WhatsApp and some other clients are unreliable
        // with WebP in link previews, even though the site itself uses it.
        url: "/images/story/og.jpg",
        width: 1200,
        height: 630,
        alt: "Rithwik and Kalyani on their wedding day"
      }
    ]
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#2b0e12"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${script.variable} ${display.variable} ${label.variable} ${body.variable} ${telugu.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
