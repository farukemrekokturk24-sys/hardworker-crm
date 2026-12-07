/**
 * Sitenin anlatım görselleri.
 *
 * Hepsi public/media altındaki gerçek proje fotoğraflarıdır; temsilî ya da
 * stok görsel kullanılmaz. Proje kartlarının görselleri veritabanından gelir,
 * buradakiler yalnızca bölüm aralarındaki sabit kompozisyonlar içindir.
 */

/** Boşluk ve Türkçe karakter içeren dosya adlarını güvenli URL'ye çevirir. */
const m = (p: string) => encodeURI(`/media/${p}`);

export const SITE_IMG = {
  pillPool: m("luxera-salamis/exterior/luxeria salamis (07).webp"),
  pillNight: m("sunrise-gold/exterior/dış mekan gece 1.webp"),
  pillTower: m("sunrise-diamond/render/10.webp"),
  aboutA: m("sunrise-platinium/exterior/01 (4).webp"),
  aboutB: m("luxera-salamis/exterior/luxeria salamis (08).webp"),
  why: m("sunrise-premium/exterior/sunrise-premium-dis-03.webp"),
  invest: m("sunrise-platinium/exterior/01 (1).webp"),
  clip: m("luxera-salamis/exterior/luxeria salamis (07).webp"),
} as const;

/** Ana sayfadaki iç mekân şeridi — veritabanı boş kalırsa kullanılan yedek. */
export const INTERIOR_FALLBACK = [
  m("sunrise-platinium/interior/2+1 (02).webp"),
  m("sunrise-premium/interior/sunrise-premium-1-1-04.webp"),
  m("sunrise-gold/interior/2.webp"),
  m("luxera-salamis/interior/1+1 (2).webp"),
  m("sunrise-platinium/interior/3+1(01).webp"),
  m("sunrise-gold/interior/1.webp"),
  m("sunrise-premium/interior/sunrise-premium-1-1-02.webp"),
  m("luxera-salamis/activity/(06)sauna.webp"),
  m("sunrise-platinium/interior/2+1 (03).webp"),
  m("sunrise-gold/interior/3 yatak odasi.webp"),
] as const;
