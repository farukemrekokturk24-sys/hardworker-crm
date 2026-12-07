"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Users, CalendarDays, Handshake, Building2, Store,
  Layers, CheckSquare, BarChart3, Settings, Image as ImageIcon,
  MessageSquare, UserCog, ExternalLink, PanelLeftClose, PanelLeftOpen,
  ShieldCheck,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { can } from "@/lib/permissions";
import { cn } from "@/lib/utils";

/**
 * Panel gezinmesi.
 *
 * Üç iş alanı (Satış · Portföy · Yönetim) ince bir ayraçla ayrılır;
 * daraltılmış hâlde yalnızca ikonlar kalır ve etiketler ipucu olarak
 * görünür. Etkin satır parlak mavi değil, sessiz nötr bir zemindir.
 */

type Item = {
  href: string;
  label: string;
  /** Role göre farklı ad (ör. danışman için "Acentelerim") */
  labelFor?: Record<string, string>;
  icon: typeof Users;
  area: string;
};

const NAV: { section: string; items: Item[] }[] = [
  {
    section: "Satış",
    items: [
      { href: "/panel", label: "Genel Bakış", icon: LayoutDashboard, area: "dashboard" },
      { href: "/panel/leadler", label: "Lead'ler", icon: Users, area: "leads" },
      { href: "/panel/randevular", label: "Randevular", icon: CalendarDays, area: "appointments" },
      { href: "/panel/satislar", label: "Satışlar", icon: Handshake, area: "deals" },
      { href: "/panel/gorevler", label: "Görevler", icon: CheckSquare, area: "tasks" },
    ],
  },
  {
    section: "Portföy",
    items: [
      { href: "/panel/projeler", label: "Projeler", icon: Building2, area: "projects" },
      { href: "/panel/daireler", label: "Daire Envanteri", icon: Layers, area: "units" },
      { href: "/panel/medya", label: "Medya", icon: ImageIcon, area: "media" },
    ],
  },
  {
    section: "Yönetim",
    items: [
      { href: "/panel/raporlar", label: "Raporlar", icon: BarChart3, area: "reports" },
      {
        href: "/panel/emlakcilar",
        label: "Emlakçı Performansı",
        labelFor: { AGENT: "Acentelerim" },
        icon: Store,
        area: "brokers",
      },
      { href: "/panel/onaylar", label: "Onay Bekleyenler", icon: ShieldCheck, area: "*" },
      { href: "/panel/mesajlar", label: "İletişim Mesajları", icon: MessageSquare, area: "leads" },
      { href: "/panel/kullanicilar", label: "Kullanıcılar", icon: UserCog, area: "*" },
      { href: "/panel/ayarlar", label: "Ayarlar", icon: Settings, area: "*" },
    ],
  },
];

export function Sidebar({
  role,
  counts,
  onNavigate,
  collapsed = false,
  onToggle,
}: {
  role: string;
  counts?: Record<string, number>;
  onNavigate?: () => void;
  collapsed?: boolean;
  onToggle?: () => void;
}) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col bg-bg border-r border-border">
      {/* Logo satırı */}
      <div
        className={cn(
          "flex h-14 shrink-0 items-center",
          collapsed ? "justify-center px-2" : "justify-between pl-4 pr-2"
        )}
      >
        {collapsed ? (
          <Logo href="/panel" size="sm" compact />
        ) : (
          <Logo href="/panel" size="sm" />
        )}
        {onToggle && !collapsed && (
          <button
            onClick={onToggle}
            aria-label="Menüyü daralt"
            className="hidden lg:grid h-8 w-8 place-items-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <PanelLeftClose size={16} />
          </button>
        )}
      </div>

      {collapsed && onToggle && (
        <button
          onClick={onToggle}
          aria-label="Menüyü genişlet"
          className="mx-auto mb-1 hidden lg:grid h-8 w-8 place-items-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink"
        >
          <PanelLeftOpen size={16} />
        </button>
      )}

      <nav
        className={cn(
          "thin-scroll flex-1 overflow-y-auto overflow-x-hidden py-2",
          collapsed ? "px-2" : "px-2.5"
        )}
      >
        {NAV.map((group, gi) => {
          const items = group.items.filter((i) => can(role, i.area) || i.area === "view");
          if (!items.length) return null;
          return (
            <div key={group.section} className={cn(gi > 0 && "mt-1 border-t border-border pt-2")}>
              {!collapsed && (
                <p className="px-2.5 pb-1 pt-1 text-[0.6875rem] font-medium text-muted/70">
                  {group.section}
                </p>
              )}
              <ul className="space-y-px">
                {items.map((item) => {
                  const active =
                    item.href === "/panel"
                      ? pathname === "/panel"
                      : pathname.startsWith(item.href);
                  const badge = counts?.[item.href];
                  const label = item.labelFor?.[role] ?? item.label;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        data-active={active}
                        aria-current={active ? "page" : undefined}
                        title={collapsed ? label : undefined}
                        className={cn("crm-nav-item", collapsed && "justify-center px-0")}
                      >
                        <item.icon size={16} strokeWidth={1.75} className="shrink-0" />
                        {collapsed ? (
                          <>
                            <span className="crm-tip">{label}</span>
                            {badge ? (
                              <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-ink" />
                            ) : null}
                          </>
                        ) : (
                          <>
                            <span className="truncate">{label}</span>
                            {badge ? <span className="crm-nav-count">{badge}</span> : null}
                          </>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* Alt bölüm — site erişimi */}
      <div className={cn("shrink-0 border-t border-border py-2", collapsed ? "px-2" : "px-2.5")}>
        <Link
          href="/"
          target="_blank"
          title={collapsed ? "Siteyi görüntüle" : undefined}
          className={cn("crm-nav-item", collapsed && "justify-center px-0")}
        >
          <ExternalLink size={16} strokeWidth={1.75} className="shrink-0" />
          {collapsed ? (
            <span className="crm-tip">Siteyi görüntüle</span>
          ) : (
            <span className="truncate">Siteyi görüntüle</span>
          )}
        </Link>
      </div>
    </div>
  );
}
