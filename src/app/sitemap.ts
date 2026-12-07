import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { siteUrl } from "@/lib/env";
import { READY_LOCALES, localePath } from "@/lib/i18n";

const BASE = siteUrl();

/** Bir yolun tüm dillerdeki karşılıkları — hreflang alternatifleri. */
function diller(path: string) {
  return Object.fromEntries(READY_LOCALES.map((l) => [l, `${BASE}${localePath(l, path)}`]));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Build sırasında veritabanı henüz bağlı olmayabilir; sitemap yüzünden
  // dağıtımın düşmemesi için sessizce statik sayfalara düşülür.
  let projects: { slug: string; updatedAt: Date }[] = [];
  try {
    projects = await prisma.project.findMany({
      where: { published: true },
      select: { slug: true, updatedAt: true },
    });
  } catch {
    projects = [];
  }

  const staticPages = [
    { path: "/", priority: 1 },
    { path: "/projeler", priority: 0.9 },
    { path: "/hakkimizda", priority: 0.7 },
    { path: "/neden-kibris", priority: 0.8 },
    { path: "/iletisim", priority: 0.7 },
    { path: "/kvkk", priority: 0.3 },
    { path: "/gizlilik", priority: 0.3 },
  ];

  const girdiler: MetadataRoute.Sitemap = [];

  for (const p of staticPages) {
    for (const l of READY_LOCALES) {
      girdiler.push({
        url: `${BASE}${localePath(l, p.path)}`,
        lastModified: new Date(),
        priority: p.priority,
        alternates: { languages: diller(p.path) },
      });
    }
  }

  for (const pr of projects) {
    const yol = `/projeler/${pr.slug}`;
    for (const l of READY_LOCALES) {
      girdiler.push({
        url: `${BASE}${localePath(l, yol)}`,
        lastModified: pr.updatedAt,
        priority: 0.9,
        alternates: { languages: diller(yol) },
      });
    }
  }

  return girdiler;
}
