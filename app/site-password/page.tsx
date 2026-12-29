import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { routing } from "../../i18n/routing";
import { verifySitePassword } from "./actions";

type Props = { searchParams: Promise<{ redirect?: string; error?: string }> };

// The gate sits outside /[locale], so speak the language of the page the
// visitor was heading to (e.g. redirect=/sr-cyrl/events), else the default.
function localeFromRedirect(redirectTo = ""): string {
  const first = redirectTo.split("/")[1];
  return routing.locales.find((l) => l === first) ?? routing.defaultLocale;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { redirect: redirectTo } = await searchParams;
  const locale = localeFromRedirect(redirectTo);
  const [t, tCommon] = await Promise.all([
    getTranslations({ locale, namespace: "sitePassword" }),
    getTranslations({ locale, namespace: "common" }),
  ]);
  // absolute: the root layout's title template only knows the default locale here.
  return { title: { absolute: `${t("metaTitle")} — ${tCommon("siteName")}` }, robots: { index: false, follow: false } };
}

export default async function SitePasswordPage({ searchParams }: Props) {
  const { redirect: redirectTo = "", error } = await searchParams;
  const t = await getTranslations({ locale: localeFromRedirect(redirectTo), namespace: "sitePassword" });

  return (
    <main className="flex min-h-screen items-center justify-center bg-black px-6 py-16 text-white">
      <div className="w-full max-w-sm">
        <p className="mb-3 text-center text-[11px] font-medium uppercase tracking-[0.3em] text-white/50">
          {t("eyebrow")}
        </p>
        <h1 className="mb-3 text-center text-2xl font-semibold tracking-tight">
          {t("heading")}
        </h1>
        <p className="mb-10 text-center text-sm leading-relaxed text-white/60">
          {t("body")}
        </p>

        <form action={verifySitePassword} className="flex flex-col gap-4">
          <input type="hidden" name="redirect" value={redirectTo} />
          <input
            type="password"
            name="password"
            autoFocus
            required
            placeholder={t("passwordPlaceholder")}
            className="w-full border border-white/25 bg-transparent px-4 py-3 text-sm text-white outline-none transition-colors placeholder:text-white/35 focus:border-white"
          />
          {error && (
            <p role="alert" className="text-center text-xs text-white/70">
              {t("error")}
            </p>
          )}
          <button
            type="submit"
            className="w-full border border-white bg-white px-4 py-3 text-sm font-medium text-black transition-colors hover:bg-black hover:text-white"
          >
            {t("submit")}
          </button>
        </form>
      </div>
    </main>
  );
}
