import { Skeleton } from "@/components/ui/crm";

/**
 * Panel sayfaları için ortak yükleme iskeleti.
 * Dönen bir çark yerine sayfanın gerçek yerleşimini taklit eder; içerik
 * geldiğinde göz yeniden konum aramaz.
 */
export function PageSkeleton({
  metrics = 0,
  rows = 6,
}: {
  metrics?: number;
  rows?: number;
}) {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Sayfa yükleniyor">
      <div>
        <Skeleton className="h-7 w-48" />
        <Skeleton className="mt-2 h-3.5 w-64" />
      </div>

      {metrics > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: metrics }).map((_, i) => (
            <div key={i} className="card p-5">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="mt-4 h-8 w-24" />
              <Skeleton className="mt-3 h-3 w-28" />
            </div>
          ))}
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="border-b border-border px-5 py-3.5">
          <Skeleton className="h-4 w-36" />
        </div>
        <div className="space-y-2 p-4">
          {Array.from({ length: rows }).map((_, i) => (
            <Skeleton key={i} className="h-11 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}
