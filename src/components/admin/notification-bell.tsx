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

const TON: Record<string, string> = {
  LINK_OPENED: "text-brand bg-brand-50",
  NEW_LEAD: "text-emerald-600 bg-emerald-50",
  DUPLICATE_LEAD: "text-amber-600 bg-amber-50",
  FOLLOW_UP: "text-violet-600 bg-violet-50",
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
        className="relative h-10 w-10 rounded-xl grid place-items-center text-muted hover:text-ink hover:bg-surface-2 transition-colors"
      >
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute top-1.5 right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white text-[0.625rem] font-bold grid place-items-center">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-12 w-[min(92vw,22rem)] card p-0 shadow-lg anim-scale origin-top-right overflow-hidden z-50">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <p className="font-semibold text-ink text-sm">Bildirimler</p>
            {unread > 0 && (
              <button
                onClick={() => start(() => { hepsiOkundu(); })}
                disabled={pending}
                className="text-xs font-semibold text-brand hover:underline disabled:opacity-50"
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
                        "h-8 w-8 rounded-lg grid place-items-center shrink-0 mt-0.5",
                        TON[b.kind] ?? "text-muted bg-surface-2"
                      )}
                    >
                      <Icon size={15} />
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
                      <span className="h-2 w-2 rounded-full bg-brand shrink-0 mt-2" />
                    )}
                  </>
                );

                const sinif = cn(
                  "w-full flex items-start gap-3 px-4 py-3 text-left border-b border-border last:border-0 transition-colors",
                  b.readAt ? "hover:bg-surface-2" : "bg-brand-50/40 hover:bg-brand-50"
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
