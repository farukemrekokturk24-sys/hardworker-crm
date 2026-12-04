import Link from "next/link";
import Image from "next/image";
import { Building2, Pencil, ExternalLink } from "lucide-react";
import { Card } from "@/components/ui/primitives";
import { PageHeader, StatusPill } from "@/components/ui/crm";
import { prisma } from "@/lib/prisma";
import { PROJECT_STATUS_LABELS } from "@/lib/constants";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Projeler" };

/** Proje durumuna göre ölçülü ton. Parlak dolgu yerine nokta kullanılır. */
const DURUM_TON: Record<string, "ok" | "warn" | "info" | "neutral"> = {
  SELLING: "ok",
  PRESALE: "info",
  CONSTRUCTION: "warn",
  COMPLETED: "neutral",
  SOLD_OUT: "neutral",
};

export default async function PanelProjectsPage() {
  const projects = await prisma.project.findMany({
    include: {
      units: { select: { status: true, price: true } },
      _count: { select: { images: true, leads: true, deals: true } },
    },
    orderBy: { order: "asc" },
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Projeler"
        description={`${projects.length} proje · ${projects.reduce((s, p) => s + p.units.length, 0)} daire`}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {projects.map((p) => {
          const available = p.units.filter((u) => u.status === "AVAILABLE");
          const prices = available.map((u) => u.price).filter((v): v is number => !!v);
          const baslangic = prices.length > 0 ? Math.min(...prices) : null;
          return (
            <Card key={p.id} className="flex flex-col overflow-hidden">
              {/* Mimari görsel, kartın merkezi */}
              <div className="relative aspect-[4/3] bg-surface-2">
                {p.coverImage ? (
                  <Image
                    src={p.coverImage}
                    alt={`${p.name} projesinden görünüm`}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                    className="object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 grid place-items-center text-border-strong">
                    <Building2 size={26} strokeWidth={1.5} />
                  </div>
                )}
                {!p.published && (
                  <span className="absolute left-3 top-3 rounded-md bg-ink/80 px-2 py-1 text-[0.6875rem] font-medium text-white backdrop-blur-sm">
                    Gizli
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="min-w-0 text-[0.9375rem] font-semibold leading-snug text-ink">
                    {p.name}
                  </h2>
                  <StatusPill tone={DURUM_TON[p.status] ?? "neutral"} className="shrink-0">
                    {PROJECT_STATUS_LABELS[p.status]}
                  </StatusPill>
                </div>

                {/* Açıklama alanı sabit yükseklikte: bilgisi eksik kartlar da hizalı durur */}
                <p className="crm-sub mt-1.5 line-clamp-2 min-h-[2.4em]">
                  {p.tagline ?? ""}
                </p>

                <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-border pt-4">
                  {[
                    { k: "Satışta", v: available.length },
                    { k: "Lead", v: p._count.leads },
                    { k: "Görsel", v: p._count.images },
                  ].map((m) => (
                    <div key={m.k}>
                      <dt className="text-[0.6875rem] text-muted">{m.k}</dt>
                      <dd className="mt-0.5 text-[0.9375rem] font-medium tabular-nums text-ink">
                        {m.v}
                      </dd>
                    </div>
                  ))}
                </dl>

                <p className="mt-3 text-[0.8125rem] text-muted">
                  {baslangic !== null ? (
                    <>
                      Başlangıç{" "}
                      <span className="font-medium tabular-nums text-ink">
                        {formatPrice(baslangic)}
                      </span>
                    </>
                  ) : (
                    "Satışta daire yok"
                  )}
                </p>

                <div className="mt-4 flex items-center gap-2 border-t border-border pt-4">
                  <Link
                    href={`/panel/projeler/${p.id}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-ink px-3 text-[0.8125rem] font-medium text-white transition-colors hover:bg-black"
                  >
                    <Pencil size={13} /> Düzenle
                  </Link>
                  <Link
                    href={`/projeler/${p.slug}`}
                    target="_blank"
                    aria-label={`${p.name} sayfasını sitede aç`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 text-[0.8125rem] font-medium text-ink-soft transition-colors hover:bg-surface-2"
                  >
                    <ExternalLink size={13} /> Sitede
                  </Link>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
