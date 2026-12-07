import { NextResponse, type NextRequest } from "next/server";
import { STAFF_COOKIE, REF_COOKIE } from "@/lib/cookies";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "@/lib/i18n";

/**
 * Edge katmanı üç iş yapar:
 *
 * 1. Sunum linki takibi — adreste ?ref=<kod> varsa emlakçı kodu çereze yazılır;
 *    o ziyaretten doğan lead otomatik olarak emlakçıya bağlanır.
 * 2. Panel ön elemesi — oturum çerezi yoksa giriş sayfasına yollar.
 *    Oturum anahtarı veritabanında durduğu için imza doğrulaması burada
 *    yapılamaz; asıl doğrulama sunucuda (getSession / requireSession).
 * 3. Dil yönlendirmesi — Türkçe kök dizinde kalır, istek içeride /tr/... olarak
 *    yazılır. Basılı QR kodlar ve eski linkler bu sayede aynen çalışır.
 *    Diğer diller öneklidir: /en/projeler, /fa/projeler ...
 */

// Dil önekiyle ilgisi olmayan bölümler.
const DIL_DISI = [
  "/panel",
  "/emlakci",
  "/giris",
  "/api",
  "/s/",
  "/360",
  "/media",
  "/video",
  "/brand",
  "/docs",
  "/bildirim",
  "/hesap",
];

const ONEKLI = LOCALES.filter((l) => l !== DEFAULT_LOCALE) as readonly string[];

/**
 * Eski sitenin adresleri.
 *
 * Brief: basılı QR kodlar ve mevcut linkler aynen çalışmaya devam edecek,
 * bu konuda hata kabul edilmiyor. Türkçe sayfalar zaten kök dizinde durduğu
 * için /projeler, /iletisim gibi adresler hiç değişmedi. Aşağıdakiler eski
 * sitenin farklı kurgudaki adresleri; kalıcı (301) olarak yeni karşılığına
 * gider ve adresteki ?ref=<kod> sorgu dizesi korunur.
 *
 * Bu eşleme next.config redirects yerine burada durur: proxy katmanı istekten
 * önce çalıştığı için config yönlendirmelerine sıra gelmiyor.
 */
const ESKI_ADRESLER: [RegExp, string][] = [
  [/^\/luxera[-_]?salamis(\/.*)?$/i, "/projeler/luxera-salamis"],
  [/^\/sunrise[-_]?plat[iı]n[iı]?um(\/.*)?$/i, "/projeler/sunrise-platinium"],
  [/^\/sunrise[-_]?premium(\/.*)?$/i, "/projeler/sunrise-premium"],
  [/^\/sunrise[-_]?diamond(\/.*)?$/i, "/projeler/sunrise-diamond"],
  [/^\/sunrise[-_]?gold(\/.*)?$/i, "/projeler/sunrise-gold"],
  [/^\/sunrise[-_]?apt(\/.*)?$/i, "/projeler"],
  [/^\/projelerimiz(\/.*)?$/i, "/projeler"],
  [/^\/projects(\/.*)?$/i, "/projeler"],
  [/^\/360[-_]?turlar(\/.*)?$/i, "/projeler"],
  [/^\/anasayfa\/?$/i, "/"],
  [/^\/index\.html$/i, "/"],
  [/^\/hakkimizda\/.+$/i, "/hakkimizda"],
  [/^\/iletisim\/.+$/i, "/iletisim"],
  [/^\/neden[-_]?kibris\/.+$/i, "/neden-kibris"],
];

function eskiAdres(req: NextRequest, pathname: string) {
  for (const [kalip, hedef] of ESKI_ADRESLER) {
    if (kalip.test(pathname)) {
      const url = req.nextUrl.clone();
      url.pathname = hedef;
      // Sorgu dizesi (özellikle ?ref=<emlakçı kodu>) olduğu gibi taşınır.
      return NextResponse.redirect(url, 301);
    }
  }
  return null;
}

export function proxy(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;
  const ref = searchParams.get("ref")?.trim();

  const res =
    guardPanel(req, pathname) ??
    eskiAdres(req, pathname) ??
    dilKatmani(req, pathname) ??
    NextResponse.next();

  if (ref && /^[a-z0-9-]{3,40}$/i.test(ref)) {
    res.cookies.set(REF_COOKIE, ref, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 60, // 60 gün
    });
  }

  return res;
}

function guardPanel(req: NextRequest, pathname: string) {
  const emlakci = pathname.startsWith("/emlakci");
  const isPanel = pathname.startsWith("/panel") || emlakci;
  if (!isPanel) return null;
  // İki ayrı giriş ekranı: ofis ve emlakçı.
  if (pathname === "/panel/giris" || pathname === "/emlakci/giris") return null;

  if (!req.cookies.get(STAFF_COOKIE)?.value) {
    const url = req.nextUrl.clone();
    url.pathname = emlakci ? "/emlakci/giris" : "/panel/giris";
    url.search = "";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  return null;
}

function dilKatmani(req: NextRequest, pathname: string) {
  if (DIL_DISI.some((p) => pathname === p || pathname.startsWith(p))) return null;
  // Uzantılı dosya istekleri (favicon.ico, robots.txt, sitemap.xml ...)
  if (/\.[a-z0-9]+$/i.test(pathname)) return null;

  const ilk = pathname.split("/")[1];

  // Önekli dil: olduğu gibi geçer, dil bilgisi başlığa yazılır.
  if (ONEKLI.includes(ilk)) return ilerle(req, ilk as Locale);

  // /tr/... kanonik değil; öneksiz hâline kalıcı yönlendirilir.
  if (ilk === DEFAULT_LOCALE) {
    const url = req.nextUrl.clone();
    url.pathname = pathname.slice(DEFAULT_LOCALE.length + 1) || "/";
    return NextResponse.redirect(url, 301);
  }

  // Öneksiz adres = Türkçe. Adres çubuğu değişmez.
  const url = req.nextUrl.clone();
  url.pathname = `/${DEFAULT_LOCALE}${pathname === "/" ? "" : pathname}`;
  return ilerle(req, DEFAULT_LOCALE, url);
}

function ilerle(req: NextRequest, locale: Locale, yazilacak?: URL) {
  const baslik = new Headers(req.headers);
  baslik.set("x-hw-locale", locale);
  baslik.set("x-hw-path", req.nextUrl.pathname);
  return yazilacak
    ? NextResponse.rewrite(yazilacak, { request: { headers: baslik } })
    : NextResponse.next({ request: { headers: baslik } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
