import { getTranslations, getLocale } from "next-intl/server";
import { Link } from "../../../i18n/navigation";
import { getOrderedHistoryPages, getSiteSettings } from "../../../lib/content";
import { urlFor } from "../../../sanity/lib/image";
import { applyOrder } from "../../../lib/order";
import { toTitleCase } from "../../../lib/titleCase";

const DEFAULT_PRIMARY_ORDER = ["home", "aboutUs", "events", "newspaper"];

type FooterLink = { label: string; href: string };

function FooterColumn({
  heading,
  links,
}: {
  heading: string;
  links: FooterLink[];
}) {
  return (
    <div className="flex flex-col gap-(--space-3)">
      <p className="type-label text-white/50 uppercase tracking-widest">{heading}</p>
      <ul className="flex flex-col gap-(--space-2)">
        {links.map(({ label, href }) => (
          <li key={href}>
            <Link
              href={href}
              className="type-body text-white/80 hover:text-white hover:underline transition-colors"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

const EXPLORE_LINK_DEFS: Record<string, { href: string; labelKey: string }> = {
  home: { href: "/", labelKey: "links.home" },
  aboutUs: { href: "/about", labelKey: "links.aboutUs" },
  events: { href: "/events", labelKey: "links.events" },
  newspaper: { href: "/newspaper-catalog", labelKey: "links.newspaperCatalog" },
};

const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

export async function Footer() {
  const t = await getTranslations("footer");
  const tCommon = await getTranslations("common");
  const locale = await getLocale();
  const year = new Date().getFullYear();

  const [orderedHistoryPages, settings] = await Promise.all([
    getOrderedHistoryPages(locale),
    getSiteSettings(),
  ]);

  const exploreOrder = applyOrder(DEFAULT_PRIMARY_ORDER, settings?.primaryNavOrder, (key) => key);
  const exploreLinks: FooterLink[] = exploreOrder
    .filter((key) => key in EXPLORE_LINK_DEFS)
    .map((key) => ({ label: t(EXPLORE_LINK_DEFS[key].labelKey), href: EXPLORE_LINK_DEFS[key].href }));

  const historyLinks: FooterLink[] = orderedHistoryPages.map((p) => ({
    label: p.navLabel || toTitleCase(p.title),
    href: `/history/${p.slug}`,
  }));

  // Footer shows the logo up to 76px high (md:h-19); request 2x for retina.
  const logoUrl = settings?.logoLight
    ? urlFor(settings.logoLight).height(152).auto("format").url()
    : "/logo-text-white.svg";
  // The Studio validates the email too; this guards values written another way.
  const footerEmail =
    settings?.footerEmail && EMAIL_RE.test(settings.footerEmail.trim())
      ? settings.footerEmail.trim()
      : "contact@ravnagorachetniks.org";
  const footerAddressLines = settings?.footerAddressLines?.length
    ? settings.footerAddressLines
    : ["1350 Woodview Drive", "Crown Point, Indiana", "46307"];

  const supportLinks: FooterLink[] = [
    { label: t("links.membership"), href: "/membership" },
    { label: t("links.donate"), href: "/donate" },
  ];

  const accountLinks: FooterLink[] = [
    { label: t("links.login"), href: "/login" },
    { label: t("links.createAccount"), href: "/signup" },
  ];

  return (
    <footer className="bg-blue-2 w-full text-white">
      <div className="max-w-[1512px] mx-auto px-4 md:px-6 xl:px-10 py-(--space-8) flex flex-col gap-(--space-8)">

        {/* Brand + link columns */}
        <div className="flex flex-col xl:flex-row xl:items-start xl:justify-between gap-(--space-8)">
          <div className="flex flex-col gap-(--space-3) max-w-xs">
            <img
              src={logoUrl}
              alt={tCommon("logoAlt")}
              className="h-15 md:h-19 w-auto"
            />
            <p className="type-label text-white/50 uppercase tracking-widest">
              {t("chapter")}
            </p>
            <p className="type-body text-white/80">{t("orgName")}</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-(--space-6) gap-y-(--space-7) xl:gap-x-(--space-8)">
            <FooterColumn heading={t("explore")} links={exploreLinks} />
            <FooterColumn heading={t("links.history")} links={historyLinks} />
            <FooterColumn heading={t("support")} links={supportLinks} />
            <FooterColumn heading={t("account")} links={accountLinks} />
          </div>
        </div>

        <div className="w-full h-px bg-white/25" />

        {/* Contact + address */}
        <div className="flex flex-col md:flex-row md:justify-between gap-(--space-5)">
          <div className="flex flex-col gap-(--space-3)">
            <p className="type-label text-white/50 uppercase tracking-widest">
              {t("contactInfo")}
            </p>
            <a
              href={`mailto:${footerEmail}`}
              className="flex items-center gap-(--space-2) type-body text-white/80 hover:text-white transition-colors"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="shrink-0"
              >
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <polyline points="2,4 12,13 22,4" />
              </svg>
              {footerEmail}
            </a>
          </div>

          <address className="not-italic flex flex-col gap-(--space-1) type-body text-white/70 md:text-right">
            {footerAddressLines.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </address>
        </div>

        <div className="w-full h-px bg-white/25" />

        {/* Bottom bar */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-(--space-2)">
          <p className="type-caption text-white/60">
            © {year} {t("orgName")}. {t("rights")}
          </p>
          <p className="type-caption text-white/40 uppercase tracking-widest">
            {t("chapter")}
          </p>
        </div>
      </div>
    </footer>
  );
}
