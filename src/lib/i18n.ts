// Çok dilli site altyapısı.
//
// Türkçe KÖK dizinde kalır (/projeler). Briefte basılı QR kodların ve mevcut
// linklerin aynen çalışması şart koşulduğu için varsayılan dile önek
// eklenmez; middleware isteği içeride /tr/... adresine yazar, tarayıcıdaki
// adres değişmez. Diğer diller öneklidir: /en/projeler, /fa/projeler ...

export const LOCALES = ["tr", "en", "de", "ru", "fa"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "tr";

/** Sağdan sola yazılan diller. */
export const RTL_LOCALES: readonly Locale[] = ["fa"];

export const LOCALE_LABELS: Record<Locale, string> = {
  tr: "Türkçe",
  en: "English",
  de: "Deutsch",
  ru: "Русский",
  fa: "فارسی",
};

/** Dil değiştiricide görünen kısa kod. */
export const LOCALE_SHORT: Record<Locale, string> = {
  tr: "TR",
  en: "EN",
  de: "DE",
  ru: "RU",
  fa: "FA",
};

/** <html lang> değeri. */
export const LOCALE_HTML_LANG: Record<Locale, string> = {
  tr: "tr",
  en: "en",
  de: "de",
  ru: "ru",
  fa: "fa-IR",
};

/** Open Graph yerel kodu. */
export const LOCALE_OG: Record<Locale, string> = {
  tr: "tr_TR",
  en: "en_US",
  de: "de_DE",
  ru: "ru_RU",
  fa: "fa_IR",
};

/**
 * Çevirisi tamamlanmış ve yayına açık diller.
 *
 * Brief: dil değişince sayfanın tamamı değişecek, çeviriyi yapay zekâ
 * hazırlayacak, her dili bilen biri kontrol edecek. Kontrol edilmemiş dil
 * menüde görünmez ve arama motorlarına verilmez; adresi doğrudan yazılırsa
 * çalışır, böylece çeviri doldukça tek satırda açılır.
 */
export const READY_LOCALES: readonly Locale[] = ["tr"];

export function isReadyLocale(l: Locale): boolean {
  return READY_LOCALES.includes(l);
}

export function isLocale(v: string | undefined | null): v is Locale {
  return !!v && (LOCALES as readonly string[]).includes(v);
}

export function dirOf(locale: Locale): "ltr" | "rtl" {
  return RTL_LOCALES.includes(locale) ? "rtl" : "ltr";
}

/**
 * Dile göre site içi bağlantı üretir.
 * Türkçede önek yoktur; diğer dillerde `/en/...` biçiminde döner.
 */
export function localePath(locale: Locale, path: string): string {
  const p = path === "/" ? "" : path.startsWith("/") ? path : `/${path}`;
  if (locale === DEFAULT_LOCALE) return p || "/";
  return `/${locale}${p}`;
}
