"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import {
  Bell, Link2, UserPlus, AlertTriangle, CalendarClock, Check,
} from "lucide-react";
import { bildirimOkundu, hepsiOkundu } from "@/app/bildirim/actions";
import { cn, formatDateTime } from "@/lib/utils";

export type Bildirim = {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  href: string | null;
  readAt: string | null;
  createdAt: string;
};

const IKON: Record<string, typeof Bell> = {
  LINK_OPENED: Link2,
  NEW_LEAD: UserPlus,
  DUPLICATE_LEAD: AlertTriangle,
  FOLLOW_UP: CalendarClock,
};

// Panelde renkli ikon kutusu yok; tek renk, sessiz işaretler.
const TON: Record<string, string> = {
  LINK_OPENED: "text-[var(--info)]",
  NEW_LEAD: "text-[var(--ok)]",
  DUPLICATE_LEAD: "text-[var(--warn)]",
  FOLLOW_UP: "text-muted",
};

/** Panel içi bildirim zili — dış servis kullanılmaz. */
export function NotificationBell({
  items,
  unread,
}: {
  items: Bildirim[];
  unread: number;
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const kutu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const disari = (e: MouseEvent) => {
      if (kutu.current && !kutu.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", disari);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", disari);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div className="relative" ref={kutu}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={unread > 0 ? `${unread} okunmamış bildirim` : "Bildirimler"}
        aria-expanded={open}
        className="relative grid h-9 w-9 place-items-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink"
      >
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute right-1 top-1 grid h-[15px] min-w-[15px] place-items-center rounded-full bg-ink px-1 text-[0.5625rem] font-semibold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="anim-scale absolute right-0 top-11 z-50 w-[min(92vw,22rem)] origin-top-right overflow-hidden rounded-[var(--r-card)] border border-border bg-surface p-0 shadow-[0_16px_40px_-20px_rgb(20_20_20/0.3)]">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <p className="text-[0.8125rem] font-semibold text-ink">Bildirimler</p>
            {unread > 0 && (
              <button
                onClick={() => start(() => { hepsiOkundu(); })}
                disabled={pending}
                className="text-xs font-medium text-muted transition-colors hover:text-ink disabled:opacity-50"
              >
                Tümünü okundu say
              </button>
            )}
          </div>

          <div className="max-h-[22rem] overflow-y-auto thin-scroll">
            {items.length === 0 ? (
              <p className="px-4 py-8 text-sm text-muted text-center">
                Henüz bildirim yok.
              </p>
            ) : (
              items.map((b) => {
                const Icon = IKON[b.kind] ?? Bell;
                const govde = (
                  <>
                    <span
                      className={cn(
                        "mt-0.5 grid h-5 w-5 shrink-0 place-items-center",
                        TON[b.kind] ?? "text-muted"
                      )}
                    >
                      <Icon size={15} strokeWidth={1.75} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[0.8125rem] font-semibold text-ink leading-snug">
                        {b.title}
                      </span>
                      {b.body && (
                        <span className="block text-xs text-muted mt-0.5 leading-snug">
                          {b.body}
                        </span>
                      )}
                      <span className="block text-[0.6875rem] text-muted mt-1">
                        {formatDateTime(b.createdAt)}
                      </span>
                    </span>
                    {!b.readAt && (
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-ink" />
                    )}
                  </>
                );

                const sinif = cn(
                  "flex w-full items-start gap-2.5 border-b border-border px-4 py-3 text-left transition-colors last:border-0 hover:bg-surface-2",
                  !b.readAt && "bg-surface-2/60"
                );

                return b.href ? (
                  <Link
                    key={b.id}
                    href={b.href}
                    className={sinif}
                    onClick={() => {
                      setOpen(false);
                      if (!b.readAt) start(() => { bildirimOkundu(b.id); });
                    }}
                  >
                    {govde}
                  </Link>
                ) : (
                  <button
                    key={b.id}
                    className={sinif}
                    onClick={() => { if (!b.readAt) start(() => { bildirimOkundu(b.id); }); }}
                  >
                    {govde}
                  </button>
                );
              })
            )}
          </div>

          {items.length > 0 && (
            <p className="px-4 py-2.5 text-[0.6875rem] text-muted border-t border-border flex items-center gap-1.5">
              <Check size={12} /> Bildirimler yalnızca panelde gösterilir.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
