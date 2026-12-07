"use client";

import { useState, useRef, useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, LogOut, ChevronRight, Search, UserCircle } from "lucide-react";
import { NotificationBell, type Bildirim } from "@/components/admin/notification-bell";
import { CommandPalette } from "@/components/admin/command-palette";
import { logoutAction } from "@/app/panel/(crm)/actions";
import { Avatar } from "@/components/ui/primitives";
import { ROLE_LABELS } from "@/lib/constants";
import { avatarTone, cn } from "@/lib/utils";
import type { SessionUser } from "@/lib/auth";

/** Yol parçası → okunur ad. Bilinmeyen parçalar kırıntıya eklenmez. */
const KIRINTI: Record<string, string> = {
  panel: "Panel",
  leadler: "Lead'ler",
  yeni: "Yeni",
  randevular: "Randevular",
  satislar: "Satışlar",
  gorevler: "Görevler",
  projeler: "Projeler",
  daireler: "Daire Envanteri",
  medya: "Medya",
  raporlar: "Raporlar",
  emlakcilar: "Emlakçı Performansı",
  mesajlar: "İletişim Mesajları",
  onaylar: "Onay Bekleyenler",
  kullanicilar: "Kullanıcılar",
  ayarlar: "Ayarlar",
  hesabim: "Hesabım",
};

export function Topbar({
  user,
  onMenu,
  notifications = [],
  unread = 0,
}: {
  user: SessionUser;
  notifications?: Bildirim[];
  unread?: number;
  onMenu: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [palet, setPalet] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  // Sunucuda "Ctrl", istemcide gerçek platform: efekt içinde durum
  // değiştirmeden, kaynağı doğrudan okuyarak.
  const mac = useSyncExternalStore(
    () => () => {},
    () => /Mac|iPhone|iPad/.test(navigator.userAgent),
    () => false
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalet(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Kırıntı: "/panel" kökü hariç, tanınan parçalar.
  const parcalar = pathname.split("/").filter(Boolean).slice(1);
  const kirintilar: { label: string; href: string }[] = [];
  let yol = "/panel";
  for (const p of parcalar) {
    yol += `/${p}`;
    // Satış danışmanı için "Emlakçı Performansı" menüsü "Acentelerim"dir.
    const ad = p === "emlakcilar" && user.role === "AGENT" ? "Acentelerim" : KIRINTI[p];
    if (ad) kirintilar.push({ label: ad, href: yol });
  }

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-bg px-4 sm:px-6 lg:px-8">
        <button
          onClick={onMenu}
          aria-label="Menüyü aç"
          className="-ml-2 grid h-9 w-9 place-items-center rounded-lg text-ink transition-colors hover:bg-surface-2 lg:hidden"
        >
          <Menu size={19} />
        </button>

        {/* Kırıntı yolu */}
        <nav aria-label="Konum" className="hidden min-w-0 items-center gap-1 text-[0.8125rem] md:flex">
          <Link href="/panel" className="text-muted transition-colors hover:text-ink">
            Panel
          </Link>
          {kirintilar.map((k, i) => (
            <span key={k.href} className="flex min-w-0 items-center gap-1">
              <ChevronRight size={13} className="shrink-0 text-border-strong" />
              {i === kirintilar.length - 1 ? (
                <span className="truncate font-medium text-ink">{k.label}</span>
              ) : (
                <Link href={k.href} className="truncate text-muted transition-colors hover:text-ink">
                  {k.label}
                </Link>
              )}
            </span>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          {/* Komut paleti tetikleyicisi */}
          <button
            onClick={() => setPalet(true)}
            className="flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-2.5 text-[0.8125rem] text-muted transition-colors hover:border-border-strong hover:text-ink"
          >
            <Search size={15} />
            <span className="hidden sm:inline">Ara</span>
            <kbd className="hidden rounded border border-border px-1 py-px text-[0.625rem] font-medium sm:inline">
              {mac ? "⌘" : "Ctrl"}K
            </kbd>
          </button>

          <NotificationBell items={notifications} unread={unread} />

          <div ref={ref} className="relative">
            <button
              onClick={() => setOpen((v) => !v)}
              aria-label="Hesap menüsü"
              aria-expanded={open}
              className={cn(
                "flex h-9 items-center gap-2 rounded-lg px-1 pr-2 transition-colors hover:bg-surface-2",
                open && "bg-surface-2"
              )}
            >
              <Avatar name={user.name} size="sm" tone={avatarTone(user.uid)} className="h-7 w-7 text-[0.6875rem]" />
              <span className="hidden text-left leading-tight sm:block">
                <span className="block text-[0.8125rem] font-medium text-ink">{user.name}</span>
                <span className="block text-[0.6875rem] text-muted">
                  {ROLE_LABELS[user.role] ?? user.role}
                </span>
              </span>
            </button>

            {open && (
              <div className="anim-scale absolute right-0 top-11 w-56 origin-top-right rounded-[var(--r-xl)] border border-border bg-surface p-1.5 shadow-[0_16px_40px_-20px_rgb(20_20_20/0.3)]">
                <div className="mb-1 border-b border-border px-2.5 py-2">
                  <p className="truncate text-[0.8125rem] font-medium text-ink">{user.name}</p>
                  <p className="truncate text-xs text-muted">{user.email}</p>
                </div>
                <Link
                  href="/panel/hesabim"
                  onClick={() => setOpen(false)}
                  className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[0.8125rem] font-medium text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
                >
                  <UserCircle size={15} /> Hesabım
                </Link>
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[0.8125rem] font-medium text-[var(--danger)] transition-colors hover:bg-[var(--danger-bg)]"
                  >
                    <LogOut size={15} /> Çıkış Yap
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </header>

      <CommandPalette open={palet} onClose={() => setPalet(false)} role={user.role} />
    </>
  );
}
