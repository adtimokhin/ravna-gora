import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { getLocale } from "next-intl/server";
import { getSiteSettings } from "../lib/content";
import { urlFor } from "../sanity/lib/image";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
});

const CANONICAL_URL = "https://ravnagorachetniks.org";
// On Vercel, VERCEL_URL is the deployment hostname (no protocol). Use it so that
// relative image paths resolve to a publicly reachable URL on every deployment.
const SITE_URL = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : CANONICAL_URL;
const SITE_NAME = "Ravna Gora";
const DEFAULT_TITLE = "The Movement of Serbian Chetniks Ravne Gore";
const DEFAULT_DESCRIPTION =
  "Official website of the Movement of Serbian Chetniks Ravne Gore — USA Chapter. Preserving the Ravna Gora ideals and the legacy of those who fought for the Serbian people.";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const title = settings?.siteTitle || DEFAULT_TITLE;
  const description = settings?.siteDescription || DEFAULT_DESCRIPTION;
  const shareImage = settings?.shareImage
    ? [{ url: urlFor(settings.shareImage).width(1200).height(630).fit("crop").auto("format").url(), width: 1200, height: 630 }]
    : [{ url: "/opengraph.png", width: 1200, height: 630 }];

  return {
    title: {
      default: title,
      template: `%s — ${SITE_NAME}`,
    },
    description,
    metadataBase: new URL(SITE_URL),
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title,
      description,
      url: CANONICAL_URL,
      locale: "en_US",
      images: shareImage,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: shareImage.map((i) => i.url),
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  return (
    <html
      lang={locale}
      className={`${cormorant.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}