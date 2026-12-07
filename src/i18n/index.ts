// Sözlük yükleyici.
//
// Türkçe kaynak dildir. Diğer diller kısmi sözlük verir; eksik anahtar
// Türkçeye düşer. Böylece çeviri tamamlanmadan da sayfa bozulmaz.

import { tr } from "./tr";
import { en } from "./en";
import { de } from "./de";
import { ru } from "./ru";
import { fa } from "./fa";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n";

export type Dict = typeof tr;

export type DeepPartial<T> = T extends readonly unknown[]
  ? T
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T;

const PARCALI: Record<Exclude<Locale, typeof DEFAULT_LOCALE>, DeepPartial<Dict>> = {
  en,
  de,
  ru,
  fa,
};

/** Kaynak sözlüğü, çevirinin dolu anahtarlarıyla derin birleştirir. */
function birlestir<T>(temel: T, ustu: DeepPartial<T> | undefined): T {
  if (!ustu) return temel;
  if (typeof temel !== "object" || temel === null || Array.isArray(temel)) {
    return (ustu as T) ?? temel;
  }
  const sonuc = { ...(temel as Record<string, unknown>) };
  for (const [k, v] of Object.entries(ustu as Record<string, unknown>)) {
    if (v === undefined || v === null || v === "") continue;
    sonuc[k] = birlestir((temel as Record<string, unknown>)[k], v as never);
  }
  return sonuc as T;
}

const onbellek = new Map<Locale, Dict>();

export function getDict(locale: Locale): Dict {
  const hazir = onbellek.get(locale);
  if (hazir) return hazir;
  const d =
    locale === DEFAULT_LOCALE
      ? (tr as Dict)
      : birlestir(tr as Dict, PARCALI[locale as Exclude<Locale, typeof DEFAULT_LOCALE>]);
  onbellek.set(locale, d);
  return d;
}
