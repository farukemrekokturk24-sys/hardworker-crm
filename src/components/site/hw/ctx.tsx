"use client";

import { createContext, useContext } from "react";
import type { Dict } from "@/i18n";
import { DEFAULT_LOCALE, localePath, type Locale } from "@/lib/i18n";
import { tr } from "@/i18n/tr";

type Deger = { locale: Locale; d: Dict };

const Ctx = createContext<Deger>({ locale: DEFAULT_LOCALE, d: tr as Dict });

export function SiteLocaleProvider({
  locale,
  dict,
  children,
}: {
  locale: Locale;
  dict: Dict;
  children: React.ReactNode;
}) {
  return <Ctx.Provider value={{ locale, d: dict }}>{children}</Ctx.Provider>;
}

/** İstemci bileşenlerinde dil ve sözlük. */
export function useSite() {
  return useContext(Ctx);
}

/** Dile göre site içi bağlantı (istemci tarafı kısayolu). */
export function useHref() {
  const { locale } = useSite();
  return (path: string) => localePath(locale, path);
}
