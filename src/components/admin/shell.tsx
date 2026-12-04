"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/lib/auth";

const ANAHTAR = "hw-nav-collapsed";

/* Kenar çubuğu tercihinin tarayıcıdaki hâli.
   Efekt içinde durum değiştirmek yerine kaynağı doğrudan okuruz; sunucu
   anlık görüntüsü her zaman "genişletilmiş"tir. */
const aboneler = new Set<() => void>();

function abone(f: () => void) {
  aboneler.add(f);
  return () => { aboneler.delete(f); };
}

function oku() {
  try {
    return window.localStorage.getItem(ANAHTAR) === "1";
  } catch {
    return false;
  }
}

function yaz(v: boolean) {
  try {
    window.localStorage.setItem(ANAHTAR, v ? "1" : "0");
  } catch {
    /* depolama kapalıysa yalnızca bu oturum için geçerli olur */
  }
  aboneler.forEach((f) => f());
}

/** Sunucuda false, istemcide hidrasyondan sonra true. */
const istemcide = () => true;
const sunucuda = () => false;

/**
 * Panel kabuğu.
 *
 * Masaüstünde kenar çubuğu genişletilebilir/daraltılabilir; tercih
 * tarayıcıda saklanır. Mobilde çubuk üstten açılan bir katman olur.
 */
export function Shell({
  user,
  notifications = [],
  unread = 0,
  counts,
  children,
}: {
  user: SessionUser;
  notifications?: import("@/components/admin/notification-bell").Bildirim[];
  unread?: number;
  counts?: Record<string, number>;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const collapsed = useSyncExternalStore(abone, oku, sunucuda);
  // Geçiş animasyonu yalnızca hidrasyondan sonra çalışır; ilk boyada
  // çubuk "sıçramaz".
  const hazir = useSyncExternalStore(abone, istemcide, sunucuda);

  const toggle = useCallback(() => { yaz(!oku()); }, []);

  const genislik = collapsed ? 60 : 232;

  return (
    <div
      className="crm-theme min-h-dvh bg-bg"
      style={{ "--nav-w": `${genislik}px` } as React.CSSProperties}
    >
      {/* Masaüstü kenar çubuğu */}
      <aside
        className="fixed inset-y-0 left-0 z-40 hidden lg:block"
        style={{
          width: genislik,
          transition: hazir ? "width 200ms cubic-bezier(0.22,0.61,0.36,1)" : undefined,
        }}
      >
        <Sidebar role={user.role} counts={counts} collapsed={collapsed} onToggle={toggle} />
      </aside>

      {/* Mobil kenar çubuğu */}
      {open && (
        <>
          <div
            className="fixed inset-0 z-40 bg-ink/25 lg:hidden anim-fade"
            onClick={() => setOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-[260px] lg:hidden anim-fade-up">
            <Sidebar role={user.role} counts={counts} onNavigate={() => setOpen(false)} />
            <button
              onClick={() => setOpen(false)}
              aria-label="Menüyü kapat"
              className="absolute -right-11 top-3 grid h-9 w-9 place-items-center rounded-lg bg-surface text-ink shadow-sm"
            >
              <X size={18} />
            </button>
          </aside>
        </>
      )}

      <div
        className={cn(
          "flex min-h-dvh min-w-0 flex-col lg:pl-[var(--nav-w)]",
          hazir && "transition-[padding] duration-200 ease-[cubic-bezier(0.22,0.61,0.36,1)]"
        )}
      >
        <Topbar
          user={user}
          onMenu={() => setOpen(true)}
          notifications={notifications}
          unread={unread}
        />
        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-7">
          <div className="mx-auto w-full max-w-[1400px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
