import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { isBroker, isDirector } from "./permissions";

/**
 * Lead gizliliği — emlakçılara verilen sözün temeli.
 *
 * Kural: emlakçının getirdiği müşterinin adı, telefonu ve e-postası
 * Hardworker tarafında yalnızca direktöre açıktır. Satış danışmanı ve diğer
 * ofis rolleri bu müşteriyi "Lead 013" olarak görür; aşamayı, projeyi ve
 * tarihleri görür ama kim olduğunu görmez.
 *
 * Gizleme sunucuda yapılır (fiyat kapısındaki canSeePrices() deseninin
 * aynısı): maskelenmiş veri istemciye hiç gönderilmez. Liste, detay, arama,
 * bildirim, randevu, zaman çizelgesi ve dışa aktarma bu dosyadaki
 * yardımcılardan geçer. Yeni bir yerde lead gösterirken bu deseni koruyun.
 */

export type Izleyici = { uid: string; role: string };

type Sahiplik = {
  referredById?: string | null;
  createdById?: string | null;
};

/** Prisma select'lerine eklenecek alanlar — maskeleme bunlara bakar. */
export const GIZLILIK_ALANLARI = {
  no: true,
  referredById: true,
  createdById: true,
} as const;

/** Lead 7 → "007" */
export function leadNo(no: number): string {
  return String(no).padStart(3, "0");
}

/** Danışmanın gördüğü sabit ad: "Lead 013" */
export function leadEtiketi(no: number): string {
  return `Lead ${leadNo(no)}`;
}

/**
 * Bu izleyici müşterinin kimliğini (ad, telefon, e-posta) görebilir mi?
 *
 * - Direktör her zaman görür.
 * - Emlakçı kaynaklı olmayan (ofis / site) lead'ler ofise açıktır.
 * - Danışmanın kendi eklediği lead kendisine açık kalır.
 * - Emlakçı tarafında görünürlük ayrıca ekip kapsamıyla sınırlanır
 *   (bkz. emlakciLeadKapsami); buraya gelen lead zaten kendi ekibinindir.
 */
export function musteriAcik(lead: Sahiplik, v: Izleyici): boolean {
  if (isDirector(v.role)) return true;
  if (isBroker(v.role)) return true;
  if (!lead.referredById) return true;
  if (lead.createdById && lead.createdById === v.uid) return true;
  return false;
}

type Maskelenebilir = {
  no: number;
  name: string;
  phone?: string;
  email?: string | null;
  message?: string | null;
} & Sahiplik;

/**
 * Lead nesnesini izleyiciye göre maskeler. Kimlik alanları boşaltılır,
 * serbest metinli müşteri mesajı da (emlakçının ilk notu buraya yazılır)
 * gizlenir. `gizli: true` arayüzün ara/WhatsApp düğmelerini kaldırmasını sağlar.
 */
export function maskele<T extends Maskelenebilir>(
  lead: T,
  v: Izleyici
): T & { gizli: boolean } {
  if (musteriAcik(lead, v)) return { ...lead, gizli: false };
  const m: T & { gizli: boolean } = { ...lead, name: leadEtiketi(lead.no), gizli: true };
  if ("phone" in lead) m.phone = "";
  if ("email" in lead) m.email = null;
  if ("message" in lead) m.message = null;
  return m;
}

/** İlişkili lead (randevu, satış, görev satırı) için kısa yol. */
export function maskeliAd(
  lead: { no: number; name: string } & Sahiplik,
  v: Izleyici
): string {
  return musteriAcik(lead, v) ? lead.name : leadEtiketi(lead.no);
}

/**
 * Notu maskeler: emlakçının serbest notunda müşteri adı geçebilir. Kimliği
 * kapalı lead'lerde emlakçı notunun metni yerine yalnızca not düşüldüğü
 * bilgisi gösterilir (aşama ve tarih arayüzde ayrıca yazılır).
 */
export function notMetni(
  not: { body: string; yazarRol: string | null },
  lead: Sahiplik,
  v: Izleyici
): { body: string; gizli: boolean } {
  if (musteriAcik(lead, v) || !not.yazarRol || !isBroker(not.yazarRol)) {
    return { body: not.body, gizli: false };
  }
  return { body: "Emlakçı not düştü — içerik yalnızca direktöre açık.", gizli: true };
}

/**
 * Ofis tarafında izleyicinin görebileceği lead'ler.
 *
 * Satış danışmanı: kendisine atananlar, kendi ekledikleri ve sorumlusu
 * olduğu acentelerin (ana hesabın alt kullanıcıları dahil) getirdikleri.
 * Diğer ofis rolleri tüm lead'leri görür; kimlik yine maskelenir.
 */
export function leadKapsami(v: Izleyici): Prisma.LeadWhereInput {
  if (v.role === "AGENT") {
    return {
      OR: [
        { assignedToId: v.uid },
        { createdById: v.uid },
        { referredBy: { accountManagerId: v.uid } },
        { referredBy: { parentBroker: { accountManagerId: v.uid } } },
      ],
    };
  }
  return {};
}

/** Lead bu izleyicinin kapsamında mı — server action koruması. */
export async function leadErisimi(v: Izleyici, leadId: string): Promise<boolean> {
  if (!leadId) return false;
  const n = await prisma.lead.count({
    where: { id: leadId, deletedAt: null, ...leadKapsami(v) },
  });
  return n > 0;
}

/** Kapsam dışındaysa hata fırlatır. */
export async function assertLeadErisimi(v: Izleyici, leadId: string) {
  if (!(await leadErisimi(v, leadId))) throw new Error("FORBIDDEN");
}

/* ----------------------------------------------------------- Emlakçı tarafı */

/**
 * Emlakçının ekibi: ana hesap kendisini ve alt kullanıcılarını, tekil emlakçı
 * ve alt kullanıcı yalnızca kendisini görür. Alt kullanıcılar birbirlerinin
 * lead'lerini görmez.
 */
export async function ekipIdleri(v: Izleyici): Promise<string[]> {
  if (v.role !== "BROKER_OWNER") return [v.uid];
  const ekip = await prisma.user.findMany({
    where: { parentBrokerId: v.uid },
    select: { id: true },
  });
  return [v.uid, ...ekip.map((u) => u.id)];
}

export async function emlakciLeadKapsami(v: Izleyici): Promise<Prisma.LeadWhereInput> {
  return { referredById: { in: await ekipIdleri(v) } };
}
