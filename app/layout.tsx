import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { getLocale, getTranslations } from "next-intl/server";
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

// Title/description/site name are per-language Site Text (common.*); icons and
// the share image come from Site Settings, falling back to the files in /public.
export async function generateMetadata(): Promise<Metadata> {
  const [settings, t] = await Promise.all([getSiteSettings(), getTranslations("common")]);
  const siteName = t("siteName");
  const title = t("siteTitle");
  const description = t("siteDescription");
  const icon = (size: number) =>
    settings?.siteIcon ? urlFor(settings.siteIcon).width(size).height(size).fit("crop").format("png").url() : undefined;
  const shareImage = settings?.shareImage
    ? [{ url: urlFor(settings.shareImage).width(1200).height(630).fit("crop").auto("format").url(), width: 1200, height: 630 }]
    : [{ url: "/opengraph.png", width: 1200, height: 630 }];

  return {
    title: {
      default: title,
      template: `%s — ${siteName}`,
    },
    description,
    metadataBase: new URL(SITE_URL),
    icons: {
      icon: [{ url: icon(64) ?? "/icon.png", type: "image/png" }, { url: "/favicon.ico", sizes: "any" }],
      apple: icon(180) ?? "/apple-icon.png",
    },
    openGraph: {
      type: "website",
      siteName,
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