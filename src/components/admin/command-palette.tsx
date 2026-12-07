"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard, Users, CalendarDays, Handshake, Building2, Store,
  Layers, CheckSquare, BarChart3, Settings, Image as ImageIcon,
  MessageSquare, UserCog, Search, CornerDownLeft, Plus,
} from "lucide-react";
import { can } from "@/lib/permissions";
import { cn } from "@/lib/utils";

type Komut = {
  id: string;
  label: string;
  hint?: string;
  icon: typeof Users;
  href: string;
  area: string;
};

const KOMUTLAR: Komut[] = [
  { id: "yeni-lead", label: "Yeni lead ekle", hint: "Kayıt", icon: Plus, href: "/panel/leadler/yeni", area: "leads" },
  { id: "panel", label: "Genel Bakış", icon: LayoutDashboard, href: "/panel", area: "dashboard" },
  { id: "leadler", label: "Lead'ler", icon: Users, href: "/panel/leadler", area: "leads" },
  { id: "randevular", label: "Randevular", icon: CalendarDays, href: "/panel/randevular", area: "appointments" },
  { id: "satislar", label: "Satışlar", icon: Handshake, href: "/panel/satislar", area: "deals" },
  { id: "gorevler", label: "Görevler", icon: CheckSquare, href: "/panel/gorevler", area: "tasks" },
  { id: "projeler", label: "Projeler", icon: Building2, href: "/panel/projeler", area: "projects" },
  { id: "daireler", label: "Daire Envanteri", icon: Layers, href: "/panel/daireler", area: "units" },
  { id: "medya", label: "Medya", icon: ImageIcon, href: "/panel/medya", area: "media" },
  { id: "raporlar", label: "Raporlar", icon: BarChart3, href: "/panel/raporlar", area: "reports" },
  { id: "emlakcilar", label: "Emlakçı Performansı / Acentelerim", icon: Store, href: "/panel/emlakcilar", area: "brokers" },
  { id: "onaylar", label: "Onay Bekleyenler", icon: Users, href: "/panel/onaylar", area: "*" },
  { id: "mesajlar", label: "İletişim Mesajları", icon: MessageSquare, href: "/panel/mesajlar", area: "leads" },
  { id: "kullanicilar", label: "Kullanıcılar", icon: UserCog, href: "/panel/kullanicilar", area: "*" },
  { id: "ayarlar", label: "Ayarlar", icon: Settings, href: "/panel/ayarlar", area: "*" },
];

/** Türkçe harfleri de kapsayan basit arama normalizasyonu. */
function sadelestir(v: string) {
  return v
    .toLocaleLowerCase("tr-TR")
    .replaceAll("ı", "i").replaceAll("ğ", "g").replaceAll("ü", "u")
    .replaceAll("ş", "s").replaceAll("ö", "o").replaceAll("ç", "c");
}

/**
 * Komut paleti.
 *
 * Yalnızca var olan sayfalara gider ya da lead aramasını çalıştırır;
 * çalışmayan bir eylem sunmaz.
 */
export function CommandPalette({
  open,
  onClose,
  role,
}: {
  open: boolean;
  onClose: () => void;
  role: string;
}) {
  // Kapanınca bileşen sökülür; böylece arama kutusu ve seçim kendiliğinden
  // sıfırlanır ve efekt içinde durum değiştirmeye gerek kalmaz.
  if (!open) return null;
  return <Palet onClose={onClose} role={role} />;
}

function Palet({ onClose, role }: { onClose: () => void; role: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [sec, setSec] = useState(0);
  const girdi = useRef<HTMLInputElement>(null);

  const izinli = useMemo(
    () => KOMUTLAR.filter((k) => can(role, k.area)),
    [role]
  );

  const sonuclar = useMemo(() => {
    const t = sadelestir(q.trim());
    if (!t) return izinli;
    return izinli.filter((k) => sadelestir(k.label).includes(t));
  }, [q, izinli]);

  const aramaVar = q.trim().length >= 2 && can(role, "leads");
  const toplam = sonuclar.length + (aramaVar ? 1 : 0);

  // Katman bağlandıktan sonra odak arama kutusuna verilir.
  useEffect(() => {
    const t = window.setTimeout(() => girdi.current?.focus(), 20);
    return () => window.clearTimeout(t);
  }, []);

  const git = (i: number) => {
    if (aramaVar && i === toplam - 1) {
      router.push(`/panel/leadler?q=${encodeURIComponent(q.trim())}`);
    } else {
      const k = sonuclar[i];
      if (!k) return;
      router.push(k.href);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-ink/20 px-4 pt-[12vh] anim-fade"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Komut paleti"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-[var(--r-card)] border border-border bg-surface shadow-[0_24px_64px_-24px_rgb(20_20_20/0.3)]"
      >
        <div className="flex items-center gap-2.5 border-b border-border px-3.5">
          <Search size={16} className="shrink-0 text-muted" />
          <input
            ref={girdi}
            value={q}
            onChange={(e) => { setQ(e.target.value); setSec(0); }}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setSec((v) => (v + 1) % Math.max(toplam, 1));
              }
              if (e.key === "ArrowUp") {
                e.preventDefault();
                setSec((v) => (v - 1 + Math.max(toplam, 1)) % Math.max(toplam, 1));
              }
              if (e.key === "Enter") {
                e.preventDefault();
                git(sec);
              }
            }}
            placeholder="Sayfa bul ya da lead ara..."
            className="h-12 w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted"
          />
          <kbd className="hidden shrink-0 rounded border border-border px-1.5 py-0.5 text-[0.625rem] font-medium text-muted sm:block">
            ESC
          </kbd>
        </div>

        <div className="thin-scroll max-h-[46vh] overflow-y-auto p-1.5">
          {toplam === 0 && (
            <p className="px-3 py-6 text-center text-sm text-muted">Sonuç yok.</p>
          )}

          {sonuclar.map((k, i) => (
            <button
              key={k.id}
              onMouseEnter={() => setSec(i)}
              onClick={() => git(i)}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
                sec === i ? "bg-surface-2 text-ink" : "text-ink-soft"
              )}
            >
              <k.icon size={15} strokeWidth={1.75} className="shrink-0 text-muted" />
              <span className="min-w-0 flex-1 truncate">{k.label}</span>
              {k.hint && <span className="text-[0.6875rem] text-muted">{k.hint}</span>}
              {sec === i && <CornerDownLeft size={13} className="text-muted" />}
            </button>
          ))}

          {aramaVar && (
            <button
              onMouseEnter={() => setSec(toplam - 1)}
              onClick={() => git(toplam - 1)}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
                sec === toplam - 1 ? "bg-surface-2 text-ink" : "text-ink-soft"
              )}
            >
              <Search size={15} strokeWidth={1.75} className="shrink-0 text-muted" />
              <span className="min-w-0 flex-1 truncate">
                Lead&apos;lerde ara: <span className="font-medium text-ink">{q.trim()}</span>
              </span>
              <CornerDownLeft size={13} className="text-muted" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
