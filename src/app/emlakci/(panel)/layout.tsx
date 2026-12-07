import { redirect } from "next/navigation";
import { sonBildirimler, okunmamisSayisi } from "@/lib/notify";
import Link from "next/link";
import { LogOut, Building2, ExternalLink } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Avatar } from "@/components/ui/primitives";
import { NotificationBell } from "@/components/admin/notification-bell";
import { logoutAction } from "@/app/panel/(crm)/actions";
import { getSession, SIFRE_DEGISTIR_YOLU } from "@/lib/auth";
import { isBroker } from "@/lib/permissions";
import { avatarTone } from "@/lib/utils";

export const metadata = {
  title: { default: "Emlakçı Paneli", template: "%s | Hardworker Emlakçı" },
  robots: { index: false, follow: false },
};

export default async function BrokerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSession();
  if (!user) redirect("/emlakci/giris");
  if (user.mustChangePassword) redirect(SIFRE_DEGISTIR_YOLU);
  // Şirket içi roller kendi paneline gider; yönetici önizleme yapabilir.
  if (!isBroker(user.role) && user.role !== "SUPER_ADMIN") redirect("/panel");

  const [bildirimler, okunmamis] = await Promise.all([
    sonBildirimler(user.uid),
    okunmamisSayisi(user.uid),
  ]);

  return (
    <div className="crm-theme min-h-dvh bg-bg flex flex-col">
      <header className="sticky top-0 z-30 glass border-b border-border">
        <div className="container-x flex items-center justify-between h-16 gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Logo href="/emlakci" size="sm" />
            <span className="hidden sm:inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full bg-emerald-50 text-emerald-700 text-[0.6875rem] font-bold uppercase tracking-wider">
              {user.role === "BROKER_OWNER" ? "Acente Ana Hesap" : "Emlakçı Paneli"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <NotificationBell
              items={bildirimler.map((b) => ({
                id: b.id,
                kind: b.kind,
                title: b.title,
                body: b.body,
                href: b.href,
                readAt: b.readAt?.toISOString() ?? null,
                createdAt: b.createdAt.toISOString(),
              }))}
              unread={okunmamis}
            />
            <Link
              href="/projeler"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-[0.8125rem] font-semibold text-ink-soft hover:text-ink hover:bg-surface-2 transition-colors"
            >
              <Building2 size={15} /> Projeler <ExternalLink size={12} />
            </Link>
            <Link
              href="/emlakci/hesabim"
              className="flex items-center gap-2.5 h-10 pl-1.5 pr-3 rounded-xl hover:bg-surface-2 transition-colors"
              title="Hesabım ve şifre"
            >
              <Avatar name={user.name} size="sm" tone={avatarTone(user.uid)} />
              <span className="hidden sm:block text-[0.8125rem] font-semibold text-ink truncate max-w-[140px]">
                {user.name}
              </span>
            </Link>
            <form action={logoutAction}>
              <button
                type="submit"
                aria-label="Çıkış yap"
                className="h-10 w-10 rounded-xl grid place-items-center text-muted hover:text-rose-600 hover:bg-rose-50 transition-colors"
              >
                <LogOut size={17} />
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="flex-1 container-x py-6 sm:py-8">{children}</main>
    </div>
  );
}
