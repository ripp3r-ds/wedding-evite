import type { Metadata } from "next";

// The invitation now lives here as an archive. Its link preview stays what it
// was when it was sent, and still must not carry the date, which the guest
// scratched off.
const description =
  "We've made a little invitation. Open it and come celebrate with us.";

export const metadata: Metadata = {
  title: "Rithwik & Kalyani are getting married",
  description,
  robots: { index: false, follow: false },
  openGraph: {
    title: "Rithwik & Kalyani are getting married",
    description,
    type: "website",
    url: "/invitation",
    images: [
      {
        // JPEG on purpose: WhatsApp and some other clients are unreliable
        // with WebP in link previews, even though the site itself uses it.
        url: "/images/couple/opening-og.jpg",
        width: 848,
        height: 1264,
        alt: "Rithwik and Kalyani"
      }
    ]
  }
};

export default function InvitationLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
