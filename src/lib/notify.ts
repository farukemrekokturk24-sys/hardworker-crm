import { prisma } from "@/lib/prisma";
import { leadEtiketi, musteriAcik } from "@/lib/lead-gizlilik";

/**
 * Panel içi bildirimler. Dış servis (WhatsApp, e-posta, push) kullanılmaz;
 * bildirim yalnızca panele girildiğinde görülür.
 */

export type BildirimTuru =
  | "LINK_OPENED"    // müşteri sunum linkini açtı
  | "NEW_LEAD"       // yeni müşteri adayı düştü
  | "DUPLICATE_LEAD" // aynı numara ikinci kez kaydedilmeye çalışıldı
  | "FOLLOW_UP"      // günü gelen takip hatırlatması
  | "APPROVAL"       // çakışan kayıt onaya düştü / karar verildi
  | "DELETE_REQUEST"; // danışman lead silmek istiyor

export const TUR_ETIKET: Record<BildirimTuru, string> = {
  LINK_OPENED: "Link açıldı",
  NEW_LEAD: "Yeni lead",
  DUPLICATE_LEAD: "Mükerrer kayıt",
  FOLLOW_UP: "Takip zamanı",
  APPROVAL: "Onay",
  DELETE_REQUEST: "Silme isteği",
};

/** Tek kullanıcıya bildirim bırakır. Hata olursa akışı bozmaz. */
export async function bildir(input: {
  userId: string;
  kind: BildirimTuru;
  title: string;
  body?: string | null;
  href?: string | null;
  leadId?: string | null;
}) {
  try {
    await prisma.notification.create({
      data: {
        userId: input.userId,
        kind: input.kind,
        title: input.title,
        body: input.body ?? null,
        href: input.href ?? null,
        leadId: input.leadId ?? null,
      },
    });
  } catch (e) {
    console.error("bildir", e);
  }
}

/** Birden çok kullanıcıya aynı bildirimi bırakır (yinelenen id'ler elenir). */
export async function bildirCok(
  userIds: (string | null | undefined)[],
  input: Omit<Parameters<typeof bildir>[0], "userId">
) {
  const hedefler = [...new Set(userIds.filter(Boolean) as string[])];
  await Promise.all(hedefler.map((userId) => bildir({ ...input, userId })));
}

/**
 * Ofis tarafındaki yöneticiler ve satış müdürleri — lead akışıyla ilgili
 * bildirimler bunlara gider.
 */
export async function ofisYoneticileri(): Promise<string[]> {
  const users = await prisma.user.findMany({
    where: { active: true, role: { in: ["SUPER_ADMIN", "SALES_MANAGER"] } },
    select: { id: true },
  });
  return users.map((u) => u.id);
}

/** Direktör(ler) — çakışan kayıt ve silme onayları yalnızca onlara gider. */
export async function direktorler(): Promise<string[]> {
  const users = await prisma.user.findMany({
    where: { active: true, role: "SUPER_ADMIN" },
    select: { id: true },
  });
  return users.map((u) => u.id);
}

/** Okunmamış bildirim sayısı. */
export async function okunmamisSayisi(userId: string): Promise<number> {
  try {
    return await prisma.notification.count({ where: { userId, readAt: null } });
  } catch {
    return 0;
  }
}

/** Son bildirimler (okunmuşlar dahil). */
export async function sonBildirimler(userId: string, take = 12) {
  try {
    return await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take,
    });
  } catch {
    return [];
  }
}

/**
 * Günü gelmiş takip hatırlatmalarını bildirime çevirir.
 * Panel her açıldığında çağrılır; aynı lead için gün içinde tekrar bildirim
 * oluşturmaz.
 */
export async function takipHatirlatmalariniIsle(user: { uid: string; role: string }) {
  const userId = user.uid;
  const simdi = new Date();
  const gunBasi = new Date(simdi);
  gunBasi.setHours(0, 0, 0, 0);

  try {
    const gunu_gelenler = await prisma.lead.findMany({
      where: {
        deletedAt: null,
        assignedToId: userId,
        followUpDoneAt: null,
        followUpAt: { lte: simdi },
      },
      select: {
        id: true, no: true, name: true, followUpNote: true,
        referredById: true, createdById: true,
      },
      take: 20,
    });
    if (!gunu_gelenler.length) return;

    const zatenVar = await prisma.notification.findMany({
      where: {
        userId,
        kind: "FOLLOW_UP",
        createdAt: { gte: gunBasi },
        leadId: { in: gunu_gelenler.map((l) => l.id) },
      },
      select: { leadId: true },
    });
    const varSet = new Set(zatenVar.map((n) => n.leadId));

    await Promise.all(
      gunu_gelenler
        .filter((l) => !varSet.has(l.id))
        .map((l) =>
          bildir({
            userId,
            kind: "FOLLOW_UP",
            // Emlakçı müşterisinin adı danışmana gösterilmez.
            title: `${musteriAcik(l, user) ? l.name : leadEtiketi(l.no)} için takip zamanı`,
            body: l.followUpNote ?? "Aramanız gereken müşteri.",
            href: `/panel/leadler/${l.id}`,
            leadId: l.id,
          })
        )
    );
  } catch (e) {
    console.error("takipHatirlatmalariniIsle", e);
  }
}
