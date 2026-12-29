"use client";

import { createContext, useContext } from "react";

export type SiteNavLink = { title: string; href: string };

type SiteNavContextValue = {
  historyLinks: SiteNavLink[];
  primaryNavOrder: string[] | undefined;
  logoUrl: string | undefined;
};

const SiteNavContext = createContext<SiteNavContextValue>({
  historyLinks: [],
  primaryNavOrder: undefined,
  logoUrl: undefined,
});

export function useSiteNav() {
  return useContext(SiteNavContext);
}

// Fetched once, server-side, in app/[locale]/layout.tsx — lets the client
// Navbar render the same history order and nav order as the server-rendered
// catalog/footer, without fetching Sanity data itself.
export function SiteNavProvider({
  historyLinks,
  primaryNavOrder,
  logoUrl,
  children,
}: SiteNavContextValue & { children: React.ReactNode }) {
  return (
    <SiteNavContext.Provider value={{ historyLinks, primaryNavOrder, logoUrl }}>
      {children}
    </SiteNavContext.Provider>
  );
}
