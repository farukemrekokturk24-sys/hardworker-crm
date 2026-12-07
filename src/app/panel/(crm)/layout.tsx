import { redirect } from "next/navigation";
import { Shell } from "@/components/admin/shell";
import { sonBildirimler, okunmamisSayisi, takipHatirlatmalariniIsle } from "@/lib/notify";
import { getSession, SIFRE_DEGISTIR_YOLU } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isBroker, isDirector } from "@/lib/permissions";
import { leadKapsami } from "@/lib/lead-gizlilik";

export const metadata = {
  title: { default: "CRM Paneli", template: "%s | Hardworker CRM" },
  robots: { index: false, follow: false },
};

export default async function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSession();
  if (!user) redirect("/panel/giris");
  // Geçici şifreyle girildiyse önce şifre değiştirilir.
  if (user.mustChangePassword) redirect(SIFRE_DEGISTIR_YOLU);
  // Dış emlakçı şirket içi CRM'i göremez.
  if (isBroker(user.role)) redirect("/emlakci");

  // Günü gelen takip hatırlatmaları panel açıldığında bildirime çevrilir.
  await takipHatirlatmalariniIsle(user);

  const direktor = isDirector(user.role);
  const [newLeads, todayAppointments, openTasks, unreadMessages, onayBekleyen] = await Promise.all([
    prisma.lead.count({ where: { status: "NEW", deletedAt: null, ...leadKapsami(user) } }),
    prisma.appointment.count({
      where: {
        startsAt: {
          gte: new Date(new Date().setHours(0, 0, 0, 0)),
          lt: new Date(new Date().setHours(23, 59, 59, 999)),
        },
        // Tamamlanan randevular sayıya girmez.
        status: { in: ["SCHEDULED", "CONFIRMED"] },
        ...(user.role === "AGENT" ? { userId: user.uid } : {}),
      },
    }),
    prisma.task.count({ where: { done: false, assignedToId: user.uid } }),
    prisma.contactMessage.count({ where: { handled: false } }),
    direktor
      ? Promise.all([
          prisma.pendingLead.count({ where: { status: "PENDING" } }),
          prisma.lead.count({ where: { deletedAt: null, deleteRequestedAt: { not: null } } }),
        ]).then(([a, b]) => a + b)
      : Promise.resolve(0),
  ]);

  const [bildirimler, okunmamis] = await Promise.all([
    sonBildirimler(user.uid),
    okunmamisSayisi(user.uid),
  ]);

  return (
    <Shell
      user={user}
      notifications={bildirimler.map((b) => ({
        id: b.id,
        kind: b.kind,
        title: b.title,
        body: b.body,
        href: b.href,
        readAt: b.readAt?.toISOString() ?? null,
        createdAt: b.createdAt.toISOString(),
      }))}
      unread={okunmamis}
      counts={{
        "/panel/leadler": newLeads,
        "/panel/randevular": todayAppointments,
        "/panel/gorevler": openTasks,
        "/panel/mesajlar": unreadMessages,
        "/panel/onaylar": onayBekleyen,
      }}
    >
      {children}
    </Shell>
  );
}
