import "server-only";
import { prisma } from "./prisma";
import { canSeePrices } from "./visitor";
import { projectVideo } from "./media";
import { PROJECT_STATUS_LABELS } from "./constants";

export async function getSiteStats() {
  const [projects, completed, ongoing, units, sold] = await Promise.all([
    prisma.project.count({ where: { published: true } }),
    prisma.project.count({ where: { published: true, status: "COMPLETED" } }),
    prisma.project.count({ where: { published: true, status: "ONGOING" } }),
    prisma.unit.count(),
    prisma.unit.count({ where: { status: "SOLD" } }),
  ]);
  return { projects, completed, ongoing, units, sold };
}

export async function getProjectBySlug(slug: string) {
  return prisma.project.findFirst({
    where: { slug, published: true },
    include: {
      images: { orderBy: [{ category: "asc" }, { order: "asc" }] },
      blocks: { orderBy: { order: "asc" } },
      units: { orderBy: [{ order: "asc" }], include: { block: true } },
    },
  });
}

/* ==========================================================================
   Site tasarımı için proje verisi
   ========================================================================== */

export type SiteProject = {
  slug: string;
  name: string;
  /** Vitrindeki iri başlık — proje ailesinden ayrışan kelime. */
  short: string;
  tagline: string;
  description: string;
  status: string;
  statusLabel: string;
  district: string;
  delivery: string;
  unitsLabel: string;
  types: string;
  features: string[];
  cover: string | null;
  gallery: string[];
  video: string | null;
  poster: string | null;
  /** Arkasında gerçek bir tur olmayan projede 360 butonu gösterilmez. */
  tourUrl: string | null;
  totalUnits: number;
  availableUnits: number;
  reservedUnits: number;
  minPrice: number | null;
  hasPrice: boolean;
};

/**
 * Vitrin başlığı: "Sunrise Platinium" gibi aynı aile adını paylaşan
 * projelerde ortak ilk kelime atılır, tek başına duran projede ilk kelime
 * kullanılır. Böylece beş kartta beş farklı kelime görünür.
 */
function vitrinAdi(name: string, ortakOnekler: Set<string>): string {
  const kelimeler = name.trim().split(/\s+/);
  if (kelimeler.length > 1 && ortakOnekler.has(kelimeler[0].toLocaleLowerCase("tr"))) {
    return kelimeler.slice(1).join(" ").toLocaleUpperCase("tr");
  }
  return kelimeler[0].toLocaleUpperCase("tr");
}

function dizi(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

/** Site genelinde kullanılan proje listesi. Fiyat kapısına uyar. */
export async function getSiteProjects(locale: string = "tr"): Promise<SiteProject[]> {
  const ingilizce = locale === "en";
  const [showPrices, projects] = await Promise.all([
    canSeePrices(),
    prisma.project.findMany({
      where: { published: true },
      orderBy: [{ order: "asc" }, { createdAt: "desc" }],
      select: {
        slug: true, name: true, nameEn: true, tagline: true, taglineEn: true,
        descriptionTr: true, descriptionEn: true, status: true, district: true,
        city: true, deliveryLabel: true, coverImage: true, heroImage: true,
        tourUrl: true, features: true, featuresEn: true,
        blocks: { select: { id: true } },
        units: { select: { status: true, price: true, type: true } },
        images: {
          where: { category: { in: ["exterior", "render"] } },
          orderBy: { order: "asc" },
          select: { url: true },
          take: 4,
        },
      },
    }),
  ]);

  // Birden fazla projede geçen ilk kelimeler "aile adı" sayılır.
  const sayac = new Map<string, number>();
  for (const p of projects) {
    const ilk = p.name.trim().split(/\s+/)[0].toLocaleLowerCase("tr");
    sayac.set(ilk, (sayac.get(ilk) ?? 0) + 1);
  }
  const ortak = new Set([...sayac].filter(([, n]) => n > 1).map(([k]) => k));

  return projects.map((p) => {
    const available = p.units.filter((u) => u.status === "AVAILABLE");
    const reserved = p.units.filter((u) => u.status === "RESERVED");
    const prices = available.map((u) => u.price).filter((v): v is number => !!v);
    const min = prices.length ? Math.min(...prices) : null;

    const tipler = [...new Set(p.units.map((u) => u.type).filter(Boolean))];
    const vid = projectVideo(p.slug);
    const ozellik = ingilizce ? dizi(p.featuresEn) : dizi(p.features);

    return {
      slug: p.slug,
      name: (ingilizce ? p.nameEn : null) ?? p.name,
      short: vitrinAdi(p.name, ortak),
      tagline: ((ingilizce ? p.taglineEn : null) ?? p.tagline ?? "").trim(),
      description: ((ingilizce ? p.descriptionEn : null) ?? p.descriptionTr ?? "").trim(),
      status: p.status,
      statusLabel: PROJECT_STATUS_LABELS[p.status] ?? p.status,
      district: [p.district, p.city].filter(Boolean).join(", "),
      delivery: p.deliveryLabel ?? "",
      unitsLabel: [
        p.units.length ? `${p.units.length} bağımsız bölüm` : null,
        p.blocks.length > 1 ? `${p.blocks.length} blok` : null,
      ]
        .filter(Boolean)
        .join(" · "),
      types: tipler.length ? `${tipler[0]} – ${tipler[tipler.length - 1]}` : "",
      features: ozellik,
      cover: p.coverImage ?? p.heroImage ?? p.images[0]?.url ?? null,
      gallery: p.images.map((i) => i.url),
      video: vid?.video ?? null,
      poster: vid?.poster ?? null,
      tourUrl: p.tourUrl?.trim() || null,
      totalUnits: p.units.length,
      availableUnits: available.length,
      reservedUnits: reserved.length,
      minPrice: showPrices ? min : null,
      hasPrice: min !== null,
    };
  });
}

/** Ana sayfadaki iç mekân şeridi için gerçek iç mekân görselleri. */
export async function getInteriorShots(take = 12): Promise<string[]> {
  const rows = await prisma.projectImage.findMany({
    where: {
      category: { in: ["interior", "render"] },
      project: { published: true },
    },
    orderBy: [{ projectId: "asc" }, { order: "asc" }],
    select: { url: true },
    take: take * 3,
  });
  // Projeler arasında dönüşümlü seçerek şeridin tek projeye düşmesini önler.
  const benzersiz = [...new Set(rows.map((r) => r.url))];
  return benzersiz.slice(0, take);
}
